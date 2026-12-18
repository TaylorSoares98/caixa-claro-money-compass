# Caixa Claro — agente financeiro com MCP

## Onde o cliente já está
O dono de um pequeno comércio vive no caixa e no celular, não no app do banco. O Caixa Claro leva as respostas sobre contas, saldos e transações para um chat em português, em linguagem do dia a dia, no momento da decisão — por exemplo, antes de pagar um fornecedor ou fechar o caixa do dia.

## O que o assistente responde
- "Qual meu saldo?"
- "Quanto gastei essa semana?"
- "Quais foram minhas maiores despesas?"
- "Quanto entrou de vendas esse mês?"
- "Onde estou gastando mais?"
- Três padrões de gasto identificados nos dados (maior categoria, dia da semana com mais saída e despesa recorrente), com tabelinhas simples (categoria, valor, período) quando a resposta envolve vários valores. Há botões de perguntas rápidas para quem não sabe o que perguntar.

## De onde vem cada dado
- **Dados fictícios de contas, saldos e transações:** modelo do sandbox da Plaid, acessado via servidor MCP `mcp-server-plaid` (STDIO, com uv/uvx). Na Plaid, valor positivo é saída de dinheiro. O app publicado usa uma cópia local desses dados de demonstração e avisa isso na tela, de forma visível.
- **Explicação da integração brasileira:** documentação da Pluggy (conceito de Item e Open Finance), via servidor MCP Streamable HTTP em https://mcp.pluggy.ai/mcp, sem chave. Em produção, no Brasil, a integração seria via Open Finance/Pluggy, com consentimento do cliente — a Plaid aqui é só laboratório de dados fictícios.
- Nenhuma senha, chave ou dado bancário real é pedido pelo app, e nenhuma chave foi versionada neste repositório.

## Como configurar os servidores MCP
1. **Pluggy:** adicionar um servidor MCP Streamable HTTP com a URL https://mcp.pluggy.ai/mcp (sem chave) e conferir a conexão com o comando `/mcp`.
2. **Plaid:** criar conta de desenvolvedor, copiar o Client ID e o secret de Sandbox em Developers > Keys, instalar o uv e adicionar o `mcp-server-plaid` como servidor STDIO (via uvx), com as chaves apenas como variáveis de ambiente locais —
