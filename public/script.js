const corpoTabela = document.getElementById("corpoTabela");
const inputCodigo = document.getElementById("inputCodigo");
const msgStatus = document.getElementById("mensagemAcao");

async function carregarTabela() {
    try {
        const response = await fetch("/api/livros");
        const dados = await response.json();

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
                <td class="coluna-classificacao">${item.classificacao}</td>
                <td>${item.acervo}</td>
                <td class="coluna-status">${statusTexto}</td>
            `;
            corpoTabela.appendChild(tr);
        });
        msgStatus.textContent = "Tabela carregada com sucesso.";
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