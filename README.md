# Figurinhas

## Resumo

Todos os apps de figurinhas não tem essa funicionalidade. Ao saber quais são as minha figurinhas, tanto faltantes para completar o album quanto repetidas. É facíl fazer a comparacão de dois usuários se eu tenho repetida as faltantes do outro usuário. Facilitando, e muito a troca.

## Funcionalidades

### Gerenciamento de colecao

Aqui o usuario podera inserir e remover figurinhas a sua colecao, assim como importar/exportar uma biblioteca a partir de uma string.

A lista deve ser apresentada pensando no usuario mobile, utilizando os nomes e codigos do json

Intenamente essa colecao ficara salva em uma tabela com as colunas: collection_id, id, quantity

### Troca
Nessa aba duas opcoes serao possiveis, receber lista ou enviar lista

#### Enviar Lista
Usuario 1 deve gerar um link, onde uma string representando todas as figurinhas faltantes sera enviada como query param.

#### Receber Lista
Ao abrir [esse link](#EnviarLista) o usuario 2 consiguira ver uma lista com todas as figurinhas faltantes do usuario 1 que o usuario 2 tem repetida. Assim como a quantidade total, total de especiais (special: true) e total de comuns (special: false). O usuario entao pode selecionar dessa lista quais ele quer trocar com usuario 1. E no final ter um botao de concluir troca. Onde todas as figurinhas selecionadas sairam da sua colecao

Ao concluir, o app gera uma url, tambem como uma string nos parametros indicando quais figurinhas foram transferidas. E o usuario 1 ao abrir esse novo link pode ver a lista, conferir e adiciona-las a sua colecao.

Assim se ambos fazerem esse processo, a colecao deles estara atualizada automaticamente apos esse processo. Possibilitando uma nova troca rapidamente.

## Definicoes Tecnicas

1. O app deve funcionar 100% no cliente. Sem servidor
   1. A colecão do usuário ficara salva localmente no browser do usuário
   2. Deve haver uma opcão de transferencia, onde toda a colecão do usuário eh transferida com uma unica string de menor tamanho possivel
2. Internamente cada figurinha tera um numero int, que significa a order da mesma na colecao. Ex (120/630), significa que a colecao tem 630 figurinhas e essa especifica eh a 120.
3. Cada colecao deve ser definida com um unico json. No seguinte formato:

```json
{
 "name": "Album Copa Fifa 2026",
 "id": "7ad4efb4-a39d-479c-81b1-5fd82931b917",
 "cards": [
 {
    "id": 1,
   "name": "Cesar Romero",
   "special": true,
   "code": "ARG13"
 }, ...
 ]
}
```

