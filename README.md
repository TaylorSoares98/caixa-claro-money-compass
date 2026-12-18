# Caixa Claro Money Compass

Crie um web app de chat financeiro em português chamado "Caixa Claro", pensado para o dono de um pequeno comércio que quer entender o dinheiro da loja sem abrir o app do banco.

Como deve funcionar:

- Tela única de chat, bonita e simples no celular, com campo de pergunta e respostas em linguagem do dia a dia, sem jargão bancário.

- Use dados fictícios de demonstração (contas, saldos e transações de um comércio fictício), deixando um aviso visível de que os dados são fictícios, de um banco de teste (sandbox Plaid), e que em produção a integração brasileira seria via Open Finance/Pluggy, com consentimento do cliente.

- O assistente deve responder perguntas como: "qual meu saldo?", "quanto gastei essa semana?", "quais foram minhas maiores despesas?", "quanto entrou de vendas esse mês?" e "onde estou gastando mais?".

- Quando a resposta envolver vários valores, mostre também uma tabelinha simples (categoria, valor, período).

- Mostre três padrões de gasto identificados nos dados (por exemplo: maior categoria, dia da semana com mais saída, despesa recorrente).

- Inclua botões de perguntas rápidas para quem não sabe o que perguntar.

- Nunca peça senha, chave ou dado bancário real; se a pessoa perguntar algo fora dos dados fictícios, responda que só enxerga os dados de demonstração.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://caixa-claro-money-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8097a7ec-f42f-4ea5-b295-6ec6c5ae6df2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
