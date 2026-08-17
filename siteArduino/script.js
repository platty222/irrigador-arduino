// ========================================
// IRRIGADOR AUTOMÁTICO
// Arduino + Site
// ========================================


// ========================================
// VARIÁVEIS GLOBAIS
// ========================================

let porta = null;
let leitor = null;

let dadosUmidade = [];


// ========================================
// ELEMENTOS DO HTML
// ========================================

const botaoConectar =
    document.getElementById("conectarArduino");

const botaoLigar =
    document.getElementById("ligarSistema");

const botaoDesligar =
    document.getElementById("desligarSistema");

const statusConexao =
    document.getElementById("statusConexao");

const umidadeElemento =
    document.getElementById("umidade");

const bombaElemento =
    document.getElementById("bomba");

const plantaElemento =
    document.getElementById("planta");

const canvas =
    document.getElementById("graficoUmidade");


// ========================================
// CANVAS
// ========================================

const ctx =
    canvas.getContext("2d");


// ========================================
// CONECTAR ARDUINO
// ========================================

async function conectarArduino() {

    try {

        console.log(
            "Solicitando porta do Arduino..."
        );


        if (!navigator.serial) {

            alert(
                "Web Serial não está disponível neste navegador."
            );

            return;
        }


        // Abre a janela para escolher
        // a porta USB

        porta =
            await navigator.serial.requestPort();


        // Abre a comunicação

        await porta.open({
            baudRate: 9600
        });


        console.log(
            "Arduino conectado com sucesso!"
        );


        statusConexao.textContent =
            "🟢 Arduino conectado";


        botaoConectar.textContent =
            "✅ Arduino conectado";


        // Começa a receber os dados

        lerArduino();

    }

    catch (erro) {

        console.error(
            "Erro ao conectar:",
            erro
        );


        statusConexao.textContent =
            "🔴 Erro ao conectar";
    }
}


// ========================================
// LER ARDUINO
// ========================================

async function lerArduino() {

    if (!porta || !porta.readable) {

        console.error(
            "Porta Serial indisponível."
        );

        return;
    }


    const decoder =
        new TextDecoderStream();


    porta.readable.pipeTo(
        decoder.writable
    );


    leitor =
        decoder.readable.getReader();


    let buffer = "";


    try {

        while (true) {

            const resultado =
                await leitor.read();


            if (resultado.done) {

                break;
            }


            buffer +=
                resultado.value;


            const linhas =
                buffer.split("\n");


            buffer =
                linhas.pop();


            for (
                const linhaBruta of linhas
            ) {

                const linha =
                    linhaBruta.trim();


                if (!linha) {

                    continue;
                }


                console.log(
                    "Arduino:",
                    linha
                );


                // SISTEMA DESLIGADO

                if (
                    linha === "SISTEMA_OFF"
                ) {

                    atualizarDesligado();

                    continue;
                }


                // SISTEMA LIGADO

                if (
                    linha === "SISTEMA_ON"
                ) {

                    plantaElemento.textContent =
                        "Monitorando";

                    continue;
                }


                // UMIDADE

                const umidade =
                    Number(linha);


                if (
                    !Number.isNaN(umidade) &&
                    umidade >= 0 &&
                    umidade <= 100
                ) {

                    atualizarSistema(
                        umidade
                    );
                }
            }
        }

    }

    catch (erro) {

        console.error(
            "Erro na leitura:",
            erro
        );
    }
}


// ========================================
// ENVIAR COMANDO
// ========================================

async function enviarComando(comando) {

    if (!porta || !porta.writable) {

        alert(
            "Conecte o Arduino primeiro."
        );

        return;
    }


    try {

        const writer =
            porta.writable.getWriter();


        const encoder =
            new TextEncoder();


        await writer.write(
            encoder.encode(
                comando + "\n"
            )
        );


        writer.releaseLock();


        console.log(
            "Comando enviado:",
            comando
        );

    }

    catch (erro) {

        console.error(
            "Erro ao enviar comando:",
            erro
        );
    }
}


// ========================================
// ATUALIZAR SISTEMA
// ========================================

function atualizarSistema(umidade) {

    umidade =
        Math.max(
            0,
            Math.min(
                100,
                umidade
            )
        );


    umidadeElemento.textContent =
        Math.round(umidade) + "%";


    // SOLO SECO

    if (umidade < 30) {

        bombaElemento.textContent =
            "Ligada";

        plantaElemento.textContent =
            "Solo seco";
    }


    // ATENÇÃO

    else if (umidade < 70) {

        bombaElemento.textContent =
            "Desligada";

        plantaElemento.textContent =
            "Umidade adequada";
    }


    // SOLO ÚMIDO

    else {

        bombaElemento.textContent =
            "Desligada";

        plantaElemento.textContent =
            "Solo úmido";
    }


    // Guarda leitura

    dadosUmidade.push(
        umidade
    );


    // Mantém as últimas 60

    if (
        dadosUmidade.length > 60
    ) {

        dadosUmidade.shift();
    }


    desenharGrafico();
}


// ========================================
// SISTEMA DESLIGADO
// ========================================

function atualizarDesligado() {

    umidadeElemento.textContent =
        "--%";

    bombaElemento.textContent =
        "Desligada";

    plantaElemento.textContent =
        "Sistema desligado";
}


// ========================================
// DESENHAR GRÁFICO
// ========================================

function desenharGrafico() {

    const largura =
        canvas.clientWidth;

    const altura =
        canvas.clientHeight;


    ctx.clearRect(
        0,
        0,
        largura,
        altura
    );


    if (
        dadosUmidade.length < 2
    ) {

        return;
    }


    const espaco =
        largura /
        (dadosUmidade.length - 1);


    ctx.beginPath();


    for (
        let i = 0;
        i < dadosUmidade.length;
        i++
    ) {

        const x =
            i * espaco;


        const y =
            altura -
            (
                dadosUmidade[i] /
                100
            ) * altura;


        if (i === 0) {

            ctx.moveTo(
                x,
                y
            );

        }

        else {

            const xAnterior =
                (i - 1) * espaco;


            const yAnterior =
                altura -
                (
                    dadosUmidade[i - 1] /
                    100
                ) * altura;


            const controleX =
                (
                    xAnterior + x
                ) / 2;


            ctx.quadraticCurveTo(
                controleX,
                yAnterior,
                x,
                y
            );
        }
    }


    ctx.strokeStyle =
        "#34d399";

    ctx.lineWidth =
        4;

    ctx.lineCap =
        "round";

    ctx.lineJoin =
        "round";

    ctx.stroke();
}


// ========================================
// AJUSTAR GRÁFICO
// ========================================

function ajustarCanvas() {

    const escala =
        window.devicePixelRatio || 1;


    const largura =
        canvas.clientWidth;

    const altura =
        canvas.clientHeight;


    canvas.width =
        largura * escala;

    canvas.height =
        altura * escala;


    ctx.setTransform(
        escala,
        0,
        0,
        escala,
        0,
        0
    );


    desenharGrafico();
}


// ========================================
// BOTÕES
// ========================================

botaoConectar.addEventListener(
    "click",
    conectarArduino
);


botaoLigar.addEventListener(
    "click",
    function () {

        enviarComando("ON");
    }
);


botaoDesligar.addEventListener(
    "click",
    function () {

        enviarComando("OFF");

        atualizarDesligado();
    }
);


// ========================================
// INICIALIZAÇÃO
// ========================================

ajustarCanvas();


window.addEventListener(
    "resize",
    ajustarCanvas
);