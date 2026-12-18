# Representantes Top Ultra — site

Cotação para representantes da linha Top Ultra: **revenda** ou **consumidor final**, comissão na hora, PDF e informações dos produtos.
Clone do app de Cotações AgroZoo, com outras regras.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | Telas, histórico e PDF |
| `regras.js` | **Preços, faixas, frete e comissão** (todos os números ficam no topo do arquivo) |
| `config.js` | Endereço e chave pública do Supabase (vazio = modo demonstração) |
| `banco.sql` | Tabelas, permissões e função de salvar (rodar uma vez no Supabase) |
| `logo.png` | Logo do Top Ultra (colocar o arquivo; sem ele aparece o nome em texto) |

## Regras implementadas

**Revenda** — preço pela soma do pedido na tabela cheia: a partir de R$ 50 mil, 1ª coluna; abaixo, 2ª coluna. Mínimo R$ 20 mil.
Pagamento 30/60/90/120 dias ou à vista com 5%. Comissão por produto (10%; Top Amino e Top Full 5%); pedido só de Top Fix: 5%.
Top Amino 5 L = preço do 20 L do contrato + 3%.

**Consumidor final** — preço sugerido por embalagem (a menor é 3% mais cara); não vende abaixo do sugerido.
Top Ultra: R$ 160/L (20 L) e R$ 164,80/L (5 L), podendo baixar até R$ 150 / R$ 154,50 só em pedido de R$ 2.000 ou mais.
Comissão: 10% até o sugerido + 50% do que vender acima (frete fora). Pix à vista com 5% (vale também sobre o excedente) ou link 3x sem desconto.
Pedido abaixo de R$ 2.000: + R$ 300 de frete.

## Colocar no ar
1. Criar projeto no Supabase → SQL Editor → rodar `banco.sql`.
2. Authentication: desligar cadastro público; criar cada usuário (Add user, Auto Confirm).
3. Table Editor → `perfis`: uma linha por usuário (id do usuário, nome, `admin` = true para gerentes).
4. Copiar Project URL e chave publishable para o `config.js`.
5. GitHub: repositório `representantes-top-ultra` → Settings → Pages → `main` / root.
