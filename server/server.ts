import * as net from "net";

// 1. Criamos um servidor de rede puro (TCP Socket)
const server = net.createServer((socket) => {
  // 2. Quando um cliente (como o browser) se conecta, escutamos os bytes brutos
  socket.on("data", (rawBytes) => {
    console.log("--- BYTES BRUTOS RECEBIDOS DO NAVEGADOR ---");
    console.log(rawBytes.toString()); // Transforma os bytes em texto visível

    // 3. Escrevemos a resposta manualmente na rede usando a sintaxe exata do protocolo HTTP
    socket.write("HTTP/1.1 200 OK\r\n");
    socket.write("Content-Type: text/plain; charset=utf-8\r\n");
    socket.write("\r\n"); // Esta linha em branco diz ao navegador: "Acabou o header, o body começa agora"
    socket.write(
      "Parabéns! Você construiu um servidor HTTP do zero sem frameworks.",
    );

    socket.end(); // Fecha a conexão de rede
  });
});

// 4. Mandamos o sistema operacional escutar a porta 8080
server.listen(8080, () =>
  console.log("Laboratório ativo em http://localhost:8080"),
);
