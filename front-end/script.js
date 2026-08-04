const API_URL = 'http://localhost:5000/api';
let usuarioAtual = null;

window.addEventListener('DOMContentLoaded', () => {
    const usuarioSalvo = localStorage.getItem('usuarioAtual');
    if (usuarioSalvo) {
        try {
            usuarioAtual = JSON.parse(usuarioSalvo);
        } catch {
            localStorage.removeItem('usuarioAtual');
            usuarioAtual = null;
        }
    }

    configurarAuth();
    configurarFormulario();
    carregarRacas();
    atualizarEstadoAuth();
    carregarHistorico();
});

// ========================================
// NAVEGAÇÃO ENTRE PÁGINAS
// ========================================

function ir(pagina, event) {
    console.log(`📄 Navegando para: ${pagina}`);

    const todasAsPaginas = document.querySelectorAll('.pagina');
    todasAsPaginas.forEach(p => p.style.display = 'none');

    const todosBotoes = document.querySelectorAll('.btn-menu');
    todosBotoes.forEach(b => b.classList.remove('ativo'));

    document.getElementById(pagina).style.display = 'block';

    if (event && event.target) {
        event.target.classList.add('ativo');
    }

    window.scrollTo(0, 0);
}

// ========================================
// CARREGAR RAÇAS
// ========================================

async function carregarRacas() {
    try {
        console.log('🔄 Carregando raças do backend...');

        const resposta = await fetch(`${API_URL}/racas`);

        if (!resposta.ok) {
            throw new Error(`HTTP Error: ${resposta.status}`);
        }

        const racas = await resposta.json();
        console.log('✅ Raças carregadas:', Object.keys(racas));

        const selectRaca = document.getElementById('raca');
        selectRaca.innerHTML = '<option value="">Selecione uma raça</option>';

        for (const nome in racas) {
            const option = document.createElement('option');
            option.value = nome;
            option.textContent = nome;
            selectRaca.appendChild(option);
        }

        console.log('✅ Select preenchido com raças');

    } catch (erro) {
        console.error('❌ Erro ao carregar raças:', erro);
        const selectRaca = document.getElementById('raca');
        selectRaca.innerHTML = '<option value="">Erro ao carregar raças</option>';
    }
}

// ========================================
// AUTENTICAÇÃO
// ========================================

function configurarAuth() {
    const formCadastro = document.getElementById('form-cadastro');
    const formLogin = document.getElementById('form-login');
    const botaoToggle = document.getElementById('btn-toggle-auth');
    const authTitle = document.getElementById('auth-title');
    const authSubtitle = document.getElementById('auth-subtitle');

    function alternarAuth(modo) {
        const modoCadastro = modo === 'cadastro';

        if (formLogin) {
            formLogin.style.display = modoCadastro ? 'none' : 'grid';
            formLogin.classList.toggle('active', !modoCadastro);
        }

        if (formCadastro) {
            formCadastro.style.display = modoCadastro ? 'grid' : 'none';
            formCadastro.classList.toggle('active', modoCadastro);
        }

        if (authTitle) {
            authTitle.textContent = modoCadastro ? '🧑‍💼 Criar conta' : '🔐 Acesso ao Sistema';
        }

        if (authSubtitle) {
            authSubtitle.textContent = modoCadastro
                ? 'Preencha os dados abaixo para criar seu perfil.'
                : 'Faça login para continuar com o seu perfil.';
        }

        if (botaoToggle) {
            botaoToggle.textContent = modoCadastro
                ? 'Já tem conta? Voltar para login'
                : 'Ainda não tem conta? Cadastre-se';
        }
    }

    if (botaoToggle) {
        botaoToggle.addEventListener('click', () => {
            const cadastroAtivo = formCadastro && formCadastro.style.display !== 'none';
            alternarAuth(cadastroAtivo ? 'login' : 'cadastro');
        });
    }

    if (formCadastro) {
        formCadastro.addEventListener('submit', async (evento) => {
            evento.preventDefault();

            const dados = {
                nome: document.getElementById('cadastro-nome').value,
                email: document.getElementById('cadastro-email').value,
                senha: document.getElementById('cadastro-senha').value
            };

            try {
                const resposta = await fetch(`${API_URL}/cadastrar-usuario`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dados)
                });

                const resultado = await resposta.json();
                if (!resposta.ok || !resultado.sucesso) {
                    throw new Error(resultado.erro || 'Erro ao cadastrar usuário.');
                }

                alert('✅ Conta criada com sucesso! Agora faça login.');
                formCadastro.reset();
                alternarAuth('login');
            } catch (erro) {
                alert('❌ ' + erro.message);
            }
        });
    }

    if (formLogin) {
        formLogin.addEventListener('submit', async (evento) => {
            evento.preventDefault();

            const dados = {
                email: document.getElementById('login-email').value,
                senha: document.getElementById('login-senha').value
            };

            try {
                const resposta = await fetch(`${API_URL}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dados)
                });

                const resultado = await resposta.json();
                if (!resposta.ok || !resultado.sucesso) {
                    throw new Error(resultado.erro || 'Erro ao fazer login.');
                }

                usuarioAtual = resultado.usuario;
                localStorage.setItem('usuarioAtual', JSON.stringify(usuarioAtual));
                atualizarEstadoAuth();
                alert('✅ Login realizado com sucesso!');
                formLogin.reset();
                await carregarHistorico();
            } catch (erro) {
                alert('❌ ' + erro.message);
            }
        });
    }

    alternarAuth('login');
}

function usuarioLogado() {
    return usuarioAtual && usuarioAtual.id;
}

function atualizarEstadoAuth() {
    const usuarioAtualTexto = document.getElementById('usuario-atual');
    const botaoLogout = document.getElementById('btn-logout');
    const formLote = document.getElementById('formulario-lote');

    if (usuarioAtualTexto) {
        if (usuarioLogado()) {
            usuarioAtualTexto.textContent = `👤 Logado como ${usuarioAtual.nome} (${usuarioAtual.email})`;
        } else {
            usuarioAtualTexto.textContent = 'Nenhum usuário logado.';
        }
    }

    if (botaoLogout) {
        botaoLogout.style.display = usuarioLogado() ? 'inline-block' : 'none';
        botaoLogout.onclick = () => {
            usuarioAtual = null;
            localStorage.removeItem('usuarioAtual');
            atualizarEstadoAuth();
            carregarHistorico();
            alert('✅ Sessão encerrada com sucesso.');
        };
    }

    if (formLote) {
        const campos = formLote.querySelectorAll('input, select, button[type="submit"]');
        campos.forEach(campo => {
            campo.disabled = !usuarioLogado();
        });
    }
}

// ========================================
// CARREGAR HISTÓRICO
// ========================================

async function carregarHistorico() {
    try {
        const container = document.getElementById('historico-lista');
        if (!container) return;

        if (!usuarioLogado()) {
            container.innerHTML = '<p>Faça login para visualizar o histórico deste usuário.</p>';
            return;
        }

        const resposta = await fetch(`${API_URL}/historico?usuario_id=${usuarioAtual.id}`);

        if (!resposta.ok) {
            throw new Error(`HTTP Error: ${resposta.status}`);
        }

        const historico = await resposta.json();

        if (!historico.length) {
            container.innerHTML = '<p>Nenhum lote registrado ainda.</p>';
            return;
        }

        container.innerHTML = historico.map(item => `
            <div class="historico-item">
                <h4>${item.raca} • ${item.categoria}</h4>
                <p><strong>Quantidade:</strong> ${item.quantidade} animais</p>
                <p><strong>Lucro líquido:</strong> R$ ${Number(item.lucro_liquido).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                <p><strong>Data:</strong> ${item.data_registro}</p>
            </div>
        `).join('');

    } catch (erro) {
        console.error('❌ Erro ao carregar histórico:', erro);
        document.getElementById('historico-lista').innerHTML = '<p>Não foi possível carregar o histórico no momento.</p>';
    }
}

// ========================================
// CONFIGURAR FORMULÁRIO
// ========================================

function configurarFormulario() {
    const form = document.getElementById('formulario-lote');
    if (!form) return;

    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        console.log('📤 Formulário enviado');

        if (!usuarioLogado()) {
            alert('❌ Faça login antes de cadastrar um lote.');
            return;
        }

        const dados = {
            usuario_id: usuarioAtual.id,
            raca: document.getElementById('raca').value,
            categoria: document.getElementById('categoria').value,
            quantidade: parseInt(document.getElementById('quantidade').value),
            peso_compra: parseFloat(document.getElementById('peso_compra').value),
            preco_compra: parseFloat(document.getElementById('preco_compra').value),
            dias: parseInt(document.getElementById('dias').value),
            peso_venda: parseFloat(document.getElementById('peso_venda').value),
            preco_arroba: parseFloat(document.getElementById('preco_arroba').value),
            tipo_produtor: document.getElementById('tipo_produtor').value,
            mesmo_estado: document.getElementById('mesmo_estado').value,
            aliquota_icms: parseFloat(document.getElementById('aliquota_icms').value || 0),
            dias_transporte: parseInt(document.getElementById('dias_transporte').value || 0),
            qtd_refugo: parseInt(document.getElementById('qtd_refugo').value || 0),
            valor_refugo: parseFloat(document.getElementById('valor_refugo').value || 0),
            gastos: [
                parseFloat(document.getElementById('alimentacao').value || 0),
                parseFloat(document.getElementById('vacinas').value || 0),
                parseFloat(document.getElementById('medicamentos').value || 0),
                parseFloat(document.getElementById('frete').value || 0),
                parseFloat(document.getElementById('mao_de_obra').value || 0),
                parseFloat(document.getElementById('documentacao').value || 0)
            ]
        };

        console.log('📋 Dados do formulário:', dados);

        if (!dados.raca || !dados.categoria || !dados.tipo_produtor || !dados.mesmo_estado) {
            alert('❌ Por favor, preencha os campos obrigatórios do lote e da venda.');
            return;
        }

        if ([dados.quantidade, dados.peso_compra, dados.preco_compra, dados.dias, dados.peso_venda, dados.preco_arroba].some(Number.isNaN)) {
            alert('❌ Por favor, preencha todos os campos numéricos com valores válidos.');
            return;
        }

        const botao = form.querySelector('button[type="submit"]');
        const textOriginal = botao.textContent;
        botao.disabled = true;
        botao.textContent = '⏳ Processando...';

        try {
            console.log('🚀 Enviando dados para o backend...');

            const resposta = await fetch(`${API_URL}/cadastrar-lote`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dados)
            });

            console.log('📥 Resposta recebida. Status:', resposta.status);
            const resultado = await resposta.json();
            console.log('📊 Dados da resposta:', resultado);

            if (resultado.sucesso) {
                console.log('✅ Sucesso! Relatório gerado.');
                exibirRelatorio(resultado);
                await carregarHistorico();
                form.reset();
            } else {
                console.error('❌ Erro no backend:', resultado.erro);
                alert('❌ Erro: ' + resultado.erro);
            }

        } catch (erro) {
            console.error('❌ Erro na requisição:', erro);
            alert('❌ Erro ao conectar com o servidor!\n\nVerifique se o backend está rodando em http://localhost:5000');
        } finally {
            botao.disabled = false;
            botao.textContent = textOriginal;
        }
    });
}

// ========================================
// EXIBIR RELATÓRIO INTEGRADO
// ========================================

function exibirRelatorio(resultado) {
    const estimativa = resultado.estimativa;
    const lote = resultado.lote;
    const financeiro = resultado.resultado;

    document.getElementById('r-gmd').textContent = estimativa.gmd_medio.toFixed(2);
    document.getElementById('r-rendimento').textContent = (estimativa.rendimento_medio * 100).toFixed(1);
    document.getElementById('r-peso-final').textContent = estimativa.peso_final_estimado.toFixed(1);
    document.getElementById('r-carcaca').textContent = estimativa.peso_carcaca_estimado.toFixed(1);
    document.getElementById('r-arrobas').textContent = estimativa.arrobas_estimadas.toFixed(2);
    document.getElementById('r-total-arrobas').textContent = (estimativa.arrobas_estimadas * lote.quantidade).toFixed(1);

    document.getElementById('res-raca').textContent = lote.raca;
    document.getElementById('res-categoria').textContent = lote.categoria;
    document.getElementById('res-quantidade').textContent = `${lote.quantidade} animais`;
    document.getElementById('res-peso-compra').textContent = `${lote.peso_compra.toFixed(1)} kg`;
    document.getElementById('res-preco-compra').textContent = `R$ ${lote.preco_compra.toFixed(2)}`;
    document.getElementById('res-custo-total-compra').textContent = `R$ ${lote.custo_compra_total.toFixed(2)}`;

    document.getElementById('res-receita-bruta').textContent = `R$ ${financeiro.receita_bruta.toFixed(2)}`;
    document.getElementById('res-total-impostos').textContent = `R$ ${financeiro.total_impostos.toFixed(2)}`;
    document.getElementById('res-receita-liquida').textContent = `R$ ${financeiro.receita_liquida.toFixed(2)}`;
    document.getElementById('res-gastos-criacao').textContent = `R$ ${financeiro.gastos_totais.toFixed(2)}`;
    document.getElementById('res-custo-total').textContent = `R$ ${financeiro.custo_total.toFixed(2)}`;
    document.getElementById('res-lucro-liquido').textContent = `R$ ${financeiro.lucro_liquido.toFixed(2)}`;

    document.getElementById('res-lucro-cabeca').textContent = `R$ ${financeiro.lucro_por_cabeca.toFixed(2)}`;
    document.getElementById('res-ponto-equilibrio').textContent = `R$ ${financeiro.ponto_equilibrio.toFixed(2)} por @`;
    document.getElementById('res-refugo').textContent = `${financeiro.qtd_refugo} animais`;
    document.getElementById('res-valor-refugo').textContent = `R$ ${financeiro.total_refugo.toFixed(2)}`;
    document.getElementById('res-analise').textContent = financeiro.analise;

    const divResultado = document.getElementById('resultado-lote');
    divResultado.style.display = 'block';
    divResultado.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ========================================
// TESTAR CONEXÃO COM BACKEND
// ========================================

async function testarConexao() {
    console.log('🔌 Testando conexão com backend...');

    try {
        const resposta = await fetch(`${API_URL}/teste`);

        if (!resposta.ok) {
            throw new Error(`HTTP Error: ${resposta.status}`);
        }

        const dados = await resposta.json();
        console.log('✅ Conexão bem-sucedida:', dados);

        const divStatus = document.getElementById('status-conexao');
        const msgStatus = document.getElementById('msg-status');

        msgStatus.innerHTML = `
            <strong style="color: #2e7d32;">✅ Conectado com Sucesso!</strong><br>
            Mensagem: ${dados.mensagem}<br>
            Status: ${dados.status}
        `;

        divStatus.classList.remove('erro', 'info');
        divStatus.classList.add('sucesso');
        divStatus.style.display = 'block';

    } catch (erro) {
        console.error('❌ Erro ao conectar:', erro);

        const divStatus = document.getElementById('status-conexao');
        const msgStatus = document.getElementById('msg-status');

        msgStatus.innerHTML = `
            <strong style="color: #c62828;">❌ Conexão Falhou!</strong><br>
            Não conseguiu conectar ao backend em ${API_URL}<br><br>
            <strong>Verifique:</strong><br>
            1️⃣ O backend deve estar rodando em http://localhost:5000<br>
            2️⃣ A porta 5000 está aberta?<br>
            3️⃣ Sem erros no terminal do backend?
        `;

        divStatus.classList.remove('sucesso', 'info');
        divStatus.classList.add('erro');
        divStatus.style.display = 'block';
    }
}

console.log('🚀 Script carregado com sucesso!');
console.log('📍 Conectando ao backend em:', API_URL);