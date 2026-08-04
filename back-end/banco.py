# banco.py — Conexão e operações com banco de dados SQLite
import sqlite3
from pathlib import Path
from threading import Lock

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "banco.db"

DB_LOCK = Lock()


def get_conexao():
    conexao = sqlite3.connect(DB_PATH, check_same_thread=False)
    conexao.row_factory = sqlite3.Row
    return conexao


def criar_banco():
    conexao = get_conexao()
    cursor = conexao.cursor()

# ESSA TABELA É A DOS DADOS DO USUÁRIO
    cursor.execute ("""CREATE TABLE IF NOT EXISTS usuarios (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT NOT NULL,
    email           TEXT NOT NULL UNIQUE,
    senha           TEXT NOT NULL,
    tipo_usuario    TEXT NOT NULL DEFAULT 'comum' CHECK (tipo_usuario IN ('admin', 'comum')),
    data_criacao    TEXT NOT NULL DEFAULT (datetime('now')))
""");
    

# ESSA TABELA SERVE PARA SABERMOS OS TIPOS DE RAÇAS EXISTENTES E O PERCENTUAL DE CADA UM
    cursor.execute (""" CREATE TABLE IF NOT EXISTS racas_bovinas (
    id                          INTEGER PRIMARY KEY AUTOINCREMENT,
    nome                        TEXT NOT NULL UNIQUE,
    rendimento_carcaca_esperado REAL,
    observacoes                 TEXT)""");


# ESSA TABELA SERVE PARA ANOTARMOS OS TIPOS DE GASTOS
    cursor.execute ("""CREATE TABLE IF NOT EXISTS categorias_gasto (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    nome    TEXT NOT NULL UNIQUE)""")


# ESSA TABELA SERVE COMO UM REGISTRO GERAL DE CADA ANIMAL
    cursor.execute ("""CREATE TABLE IF NOT EXISTS animais (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    identificador           TEXT,
    raca_id                 INTEGER,
    tipo                    TEXT NOT NULL CHECK (tipo IN ('boi', 'novilha', 'vaca')),
    usuario_id              INTEGER NOT NULL,
    data_entrada            TEXT,
    status                  TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'vendido', 'morto')),
    tempo_estimado_criacao  INTEGER,
    FOREIGN KEY (raca_id) REFERENCES racas_bovinas (id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id))""")


#ESSA TABELA SERVE PARA A CRIAÇAO DE CADA LOTE
    cursor.execute ("""CREATE TABLE IF NOT EXISTS lotes (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nome            TEXT,
    usuario_id      INTEGER NOT NULL,
    data_criacao    TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id))""")


#ESSA TABELA SERVE PARA OS DADOS DE COMPRA
    cursor.execute("""CREATE TABLE IF NOT EXISTS compras (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id       INTEGER,
    data            TEXT,
    peso_compra     REAL,
    valor_pago      REAL,
    fornecedor      TEXT,
    FOREIGN KEY (animal_id) REFERENCES animais (id))""")

#ESSA TABELA SERVE PARA SABERMOS OS DADOS DA VENDA DOS ANIMAIS
    cursor.execute ("""CREATE TABLE IF NOT EXISTS vendas (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    animal_id               INTEGER,
    data                     TEXT,
    peso_venda               REAL,
    valor_recebido           REAL,
    valor_arroba_na_venda    REAL,
    FOREIGN KEY (animal_id) REFERENCES animais (id))""")

    cursor.execute("""CREATE TABLE IF NOT EXISTS dietas (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    nome                TEXT NOT NULL,
    descricao           TEXT,
    ganho_esperado_dia  REAL,
    fonte_cientifica    TEXT)""")

#ESSA TABELA SERVE PARA SABERMOS QUAL FOI O TIPO DE DIETA SEGUIDA POR CADA LOTE
    cursor.execute("""CREATE TABLE IF NOT EXISTS lote_dietas (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    lote_id       INTEGER NOT NULL,
    dieta_id        INTEGER NOT NULL,
    data_inicio     TEXT,
    data_fim        TEXT,
    FOREIGN KEY (lote_id) REFERENCES lotes (id),
    FOREIGN KEY (dieta_id) REFERENCES dietas (id))""")


    cursor.execute("""CREATE TABLE IF NOT EXISTS resultados_lote (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id          INTEGER NOT NULL,
    raca                TEXT,
    categoria           TEXT,
    quantidade          INTEGER,
    peso_compra         REAL,
    preco_compra        REAL,
    custo_compra_total  REAL,
    peso_venda          REAL,
    preco_arroba        REAL,
    dias_transporte     INTEGER,
    qtd_refugo          INTEGER,
    valor_refugo        REAL,
    total_refugo        REAL,
    receita_bruta       REAL,
    total_impostos      REAL,
    receita_liquida     REAL,
    gastos_totais       REAL,
    custo_total         REAL,
    lucro_liquido       REAL,
    lucro_por_cabeca    REAL,
    ponto_equilibrio    REAL,
    data_registro       TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id))""")


    conexao.commit()

    pass

def salvar_usuario(nome, email, senha):
    conexao = get_conexao()
    cursor = conexao.cursor()
    try:
        with DB_LOCK:
            cursor.execute(
                "INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)",
                (nome, email, senha)
            )
            conexao.commit()
        print(f"Usuário {nome} cadastrado com sucesso!")
    except sqlite3.IntegrityError:
        print("Já existe um usuário cadastrado com esse email.")
    finally:
        conexao.close()


def buscar_usuario(email, senha):
    conexao = get_conexao()
    cursor = conexao.cursor()
    with DB_LOCK:
        cursor.execute(
            "SELECT id, nome, tipo_usuario FROM usuarios WHERE email = ? AND senha = ?",
            (email, senha)
        )
        usuario = cursor.fetchone()
    conexao.close()
    if usuario:
        print(f"Login bem-sucedido! Bem-vindo, {usuario[1]}.")
        return usuario
    else:
        print("Email ou senha incorretos.")
        return None

def salvar_raca(nome, rendimento_carcaca_esperado=None, observacoes=None):
    conexao = get_conexao()
    cursor = conexao.cursor()
    try:
        with DB_LOCK:
            cursor.execute(
                "INSERT INTO racas_bovinas (nome, rendimento_carcaca_esperado, observacoes) VALUES (?, ?, ?)",
                (nome, rendimento_carcaca_esperado, observacoes)
            )
            conexao.commit()
        print(f"Raça '{nome}' cadastrada com sucesso!")
    except sqlite3.IntegrityError:
        print("Essa raça já está cadastrada.")
    finally:
        conexao.close()


def listar_racas():
    conexao = get_conexao()
    cursor = conexao.cursor()
    with DB_LOCK:
        cursor.execute("SELECT id, nome, rendimento_carcaca_esperado, observacoes FROM racas_bovinas")
        dados = cursor.fetchall()
    conexao.close()
    return dados

def salvar_categoria_gasto(nome):
    conexao = get_conexao()
    cursor = conexao.cursor()
    try:
        with DB_LOCK:
            cursor.execute("INSERT INTO categorias_gasto (nome) VALUES (?)", (nome,))
            conexao.commit()
        print(f"Categoria '{nome}' cadastrada com sucesso!")
    except sqlite3.IntegrityError:
        print("Essa categoria já existe.")
    finally:
        conexao.close()


def listar_categorias_gasto():
    conexao = get_conexao()
    cursor = conexao.cursor()
    with DB_LOCK:
        cursor.execute("SELECT id, nome FROM categorias_gasto")
        dados = cursor.fetchall()
    conexao.close()
    return dados

def salvar_resultado(resultados, usuario_id):
    conexao = get_conexao()
    cursor = conexao.cursor()
    with DB_LOCK:
        cursor.execute("""
            INSERT INTO resultados_lote (
                usuario_id, raca, categoria, quantidade, peso_compra, preco_compra,
                custo_compra_total, peso_venda, preco_arroba, dias_transporte,
                qtd_refugo, valor_refugo, total_refugo, receita_bruta, total_impostos,
                receita_liquida, gastos_totais, custo_total, lucro_liquido,
                lucro_por_cabeca, ponto_equilibrio
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            usuario_id,
            resultados["raca"], resultados["categoria"], resultados["quantidade"],
            resultados["peso_compra"], resultados["preco_compra"], resultados["custo_compra_total"],
            resultados["peso_venda"], resultados["preco_arroba"], resultados["dias_transporte"],
            resultados["qtd_refugo"], resultados["valor_refugo"], resultados["total_refugo"],
            resultados["receita_bruta"], resultados["total_impostos"], resultados["receita_liquida"],
            resultados["gastos_totais"], resultados["custo_total"], resultados["lucro_liquido"],
            resultados["lucro_por_cabeca"], resultados["ponto_equilibrio"]
        ))
        conexao.commit()
    conexao.close()
    print("Resultado do lote salvo com sucesso no histórico!")



def salvar_lote(dados_lote):
    pass


def buscar_historico(usuario_id):
    conexao = get_conexao()
    cursor = conexao.cursor()
    with DB_LOCK:
        cursor.execute("""
            SELECT raca, categoria, quantidade, lucro_liquido, data_registro
            FROM resultados_lote
            WHERE usuario_id = ?
            ORDER BY data_registro DESC
        """, (usuario_id,))
        dados = cursor.fetchall()
    conexao.close()
    return dados


criar_banco()