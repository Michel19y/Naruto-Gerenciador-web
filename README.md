# 🥷 Gerenciador de Ninjas

Ferramenta web para acompanhar a coleção de ninjas de um jogo mobile baseado em fragmentos (gacha), com os dados salvos no **Firebase Firestore**.

## ✨ Funcionalidades

- Cadastrar ninja com: nome, preço por fragmento, estrelas (raridade), fragmentos necessários, quantos ainda faltam e elemento (Fogo, Água, Vento, Terra ou Relâmpago)
- Organizar por coleção/origem (ex: Pontos do Sol, Treino de Sobrevivência)
- Editar e excluir ninjas (com confirmação antes de excluir)
- Filtrar por nome, estrelas, elemento ou coleção
- Ordenar por mais barato (custo total) ou mais perto de completar a coleção
- Estado vazio e indicador de carregamento
- Aba **Despertares** (`despertares.html`): mostra quem está mais perto do próximo despertar; só lê o `despertares.json`
- Aba **Treino** (`treino.html`): nível de treino de cada ninja e folhas que faltam até o máximo; só lê o `treino.json`

## 🛠️ Stack

- HTML + CSS + JavaScript puro (sem framework)
- **Firebase Firestore** para persistência dos dados (via `firebase-app-compat.js` / `firebase-firestore-compat.js`)
- Font Awesome para os ícones

## ▶️ Como rodar

Abra o `index.html` no navegador. É necessário ter um projeto Firebase próprio configurado (substitua o `firebaseConfig` em `app.js` pelas credenciais do seu projeto Firestore).
