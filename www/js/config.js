// config do site - Made by Evangelista PS
// nao precisa mexer aqui na mao, o configurar-firebase.sh preenche sozinho
// se o apiKey tiver vazio o site roda em modo demo, salva tudo so no navegador
// (eu uso isso pra testar e mostrar pra cliente antes de ligar o firebase)
export const firebaseConfig = {
  apiKey: "AIzaSyBNhaJB3wBvCL5EuhkxutDwXjDVJptJAZI",
  authDomain: "rasaven-loja.firebaseapp.com",
  projectId: "rasaven-loja",
  storageBucket: "rasaven-loja.firebasestorage.app",
  messagingSenderId: "711884683703",
  appId: "1:711884683703:web:ae526c1ec8b17861a9d032"
};


// senha do modo demo (so funciona qdo o firebase nao ta configurado)
export const SENHA_DEMO = "rasaven";

// código fixo da conta da dona no Firebase (UID): só ela entra no painel. Não muda quando ela troca o e-mail.
export const UID_DONA = "pHLKlKN8pKTlEfALzdT20mzf7g03";
