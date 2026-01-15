const corpoTabela = document.getElementById("corpoTabela");
const inputCodigo = document.getElementById("inputCodigo");
const msgStatus = document.getElementById("mensagemAcao");

async function carregarTabela() {
    try {
        const response = await fetch("/api/livros");
        const dados = await response.json();

        dados.sort((a, b) => {
            const cduA = a.transform_class ? String(a.transform_class).trim() : "";
            const cduB = b.transform_class ? String(b.transform_class).trim() : "";

            
            const normalizarParaCDU = (codigo) => {
                return codigo.replace(/:/g, '!'); 
            };

            const pesoA = normalizarParaCDU(cduA);
            const pesoB = normalizarParaCDU(cduB);

            if (pesoA < pesoB) return -1;
            if (pesoA > pesoB) return 1;
            return 0;
        });

        corpoTabela.innerHTML = "";
        dados.forEach((item) => {
            const tr = document.createElement("tr");
            tr.id = 'linha' + item.exemplar;
            const jaBaixado = item.scan !== null && item.scan !== '';
            let statusTexto = ""

            if (jaBaixado) {
                tr.classList.add("baixado");
                statusTexto = `Baixado (${formatarData(item.scan)})`;
            }
            tr.innerHTML = `
                <td class="coluna-exemplar">${item.exemplar}</td>
                <td class="coluna-titulo">${item.titulo}</td>
                <td class="coluna-classificacao">${item.transform_class}</td>
                <td>${item.acervo}</td>
                <td class="coluna-status">${statusTexto}</td>
            `;
            corpoTabela.appendChild(tr);
        });
        msgStatus.textContent = "Tabela carregada e ordenada com sucesso.";
    } catch (error) {
        console.error("Erro ao carregar a tabela:", error);
        msgStatus.textContent = "Erro ao carregar a tabela.";
    } 
}

inputCodigo.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
        let codigoDigitado = inputCodigo.value.trim();

        if (codigoDigitado) {

            const codigoSemZeros = String(Number(codigoDigitado));
            
            darBaixaAPI(codigoSemZeros);
            inputCodigo.value = ""; 
        }
    }
});

async function darBaixaAPI(codigo) {
    const linhaAlvo = document.getElementById('linha' + codigo);
    msgStatus.innerHTML = "Processando...";
    msgStatus.style.color = "blue";

    try {
        const response = await fetch(`/api/livros`, {
            method: "POST",
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ exemplar: codigo })
        });
        const resultado = await response.json();

        if (resultado.sucesso) {
            if (linhaAlvo) {
                linhaAlvo.classList.add("baixado");
                linhaAlvo.querySelector(".coluna-status").innerText = `Baixado (${formatarData(new Date())})`;
                linhaAlvo.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            msgStatus.textContent = `Sucesso! Exemplar ${codigo} conferido.`;
            msgStatus.style.color = "green";
        } else {
            msgStatus.textContent = `Erro: ${resultado.error || 'Não foi possível conferir o exemplar.'}`;
            msgStatus.style.color = "red";
        }
    } catch (error) {
        console.error("Erro ao dar baixa:", error);
        msgStatus.textContent = "Erro ao processar a solicitação.";
        msgStatus.style.color = "red";
    }
}

function formatarData(dataISO) {
    if (!dataISO) return '';
    const data = new Date(dataISO);
    return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

carregarTabela(); 

let cacheUltimoLivro = null; 

const btnSalvar = document.getElementById("btnSalvar");
const btnInfosAnteriores = document.getElementById("btnInfosAnteriores"); // Novo Botão
const inputsCadastro = {
    exemplar: document.getElementById("novoExemplar"),
    titulo: document.getElementById("novoTitulo"),
    transform_class: document.getElementById("novoClassificacao"),
    acervo: document.getElementById("novoAcervo")
};
const msgCadastro = document.getElementById("msgCadastro");

btnSalvar.addEventListener("click", async () => {

    const novoLivro = {
        exemplar: inputsCadastro.exemplar.value.trim(),
        titulo: inputsCadastro.titulo.value.trim(),
        transform_class: inputsCadastro.transform_class.value.trim(),
        acervo: inputsCadastro.acervo.value.trim(),
        scan: null 
    };

    if (!novoLivro.exemplar || !novoLivro.titulo || !novoLivro.transform_class) {
        msgCadastro.textContent = "Preencha Exemplar, Título e Classificação.";
        msgCadastro.style.color = "orange";
        return;
    }

    msgCadastro.textContent = "Salvando...";
    msgCadastro.style.color = "blue";

    try {
        const response = await fetch("/api/livros/create", { 
            method: "POST", 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(novoLivro)
        });

        const resultado = await response.json();

        if (response.ok || resultado.sucesso) {
            msgCadastro.textContent = "Livro cadastrado com sucesso!";
            msgCadastro.style.color = "green";

            cacheUltimoLivro = {
                titulo: novoLivro.titulo,
                transform_class: novoLivro.transform_class,
                acervo: novoLivro.acervo
            };

            inputsCadastro.exemplar.value = "";
            inputsCadastro.titulo.value = "";
            inputsCadastro.transform_class.value = "";
            inputsCadastro.acervo.value = "";

            inputsCadastro.exemplar.focus();

            await carregarTabela(); 
        } else {
            throw new Error(resultado.error || "Falha ao salvar");
        }
    } catch (error) {
        console.error(error);
        msgCadastro.textContent = "Erro ao cadastrar: " + error.message;
        msgCadastro.style.color = "red";
    }
});

btnInfosAnteriores.addEventListener("click", () => {
    if (cacheUltimoLivro) {
        // Preenche os campos com os dados guardados
        inputsCadastro.titulo.value = cacheUltimoLivro.titulo;
        inputsCadastro.transform_class.value = cacheUltimoLivro.transform_class;
        inputsCadastro.acervo.value = cacheUltimoLivro.acervo;

        inputsCadastro.exemplar.value = "";
        inputsCadastro.exemplar.focus();

        msgCadastro.textContent = "Dados anteriores carregados.";
        msgCadastro.style.color = "blue";
    } else {
        msgCadastro.textContent = "Nenhum cadastro realizado anteriormente para recuperar.";
        msgCadastro.style.color = "orange";
    }
});