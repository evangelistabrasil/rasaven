// Rasaven — configuração do site. Made by Evangelista PS
// O script configurar-firebase.sh preenche este arquivo sozinho.
// Enquanto "apiKey" estiver vazio, o site e o painel funcionam em MODO DEMONSTRAÇÃO:
// os produtos ficam guardados só neste navegador (bom para testar e mostrar ao cliente).
export const firebaseConfig = {
  apiKey: "AIzaSyBNhaJB3wBvCL5EuhkxutDwXjDVJptJAZI",
  authDomain: "rasaven-loja.firebaseapp.com",
  projectId: "rasaven-loja",
  storageBucket: "rasaven-loja.firebasestorage.app",
  messagingSenderId: "711884683703",
  appId: "1:711884683703:web:ae526c1ec8b17861a9d032"
};


// senha do modo demonstração (só vale enquanto o Firebase não estiver configurado)
export const SENHA_DEMO = "rasaven";

// código fixo da conta da dona no Firebase (UID): só ela entra no painel. Não muda quando ela troca o e-mail.
export const UID_DONA = "pHLKlKN8pKTlEfALzdT20mzf7g03";
