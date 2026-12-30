# ØRIGEM · Mundo de Cedro

Oito adultos chegam a Cedro. Em cada dia simulado, decidem como procurar comida, beber água e descansar. As experiências anteriores influenciam a trilha que escolhem. Ao longo dos anos, formam famílias, ensinam técnicas e podem se mudar para outras regiões.

Esta edição local usa o motor **01.6.6**. Cada instalação começa uma história fictícia. O painel mostra um mapa, um globo 3D e as fichas dos moradores.

## Primeira visita

Use o Node.js 22 ou superior. Abra o terminal na pasta onde está este arquivo. Nenhum pacote adicional é necessário.

Para explorar um mundo temporário, execute

```sh
node iniciar.cjs --demo
```

Abra [o painel no computador](http://127.0.0.1:3716/). Em aproximadamente um segundo a aldeia completa um dia. O painel consulta o mundo a cada cinco segundos. Um ano leva seis minutos.

1. Selecione **Lia** e acompanhe suas primeiras decisões. Abra **Árvore familiar** para explorar os vínculos que surgirem.
2. Selecione **Globo 3D**, arraste para girar e aproxime o mapa. Em **Territórios**, consulte a fauna e as reservas de cada região.
3. Em **Crises**, revise e confirme um furacão. Ele será processado na próxima virada de mês. Confira os efeitos no **Diário do Observador**.

Encerre com **Ctrl+C** no terminal. A demonstração descarta tudo ao fechar o programa e deixa a partida normal intacta.

## Guardar a história

Para iniciar uma partida persistente ou retomar a anterior, execute

```sh
node iniciar.cjs
```

Use [o mesmo painel](http://127.0.0.1:3716/). Um ano leva 2 h e 24 min nesse modo. A aldeia continua enquanto o programa estiver rodando, mesmo com o navegador fechado. Desligar o programa interrompe o relógio.

A partida fica em `.partida/cedro.json`. O programa salva a cada 15 segundos, ao fechar um dia, ao aceitar uma intervenção e ao receber **Ctrl+C**. Se o arquivo estiver ilegível, o programa encerra sem substituí-lo. Para fazer uma cópia, encerre o programa e copie a pasta `.partida`. Para começar outra história sem perder a anterior, renomeie essa pasta antes de abrir o programa.

O painel aceita conexões locais em `127.0.0.1`. Abra uma instância por vez. O programa foi criado para uso individual no próprio computador, sem autenticação ou publicação na internet.

## O que observar

- Cada partida usa a mesma semente, 42. Com os mesmos eventos nos mesmos momentos, é possível comparar trajetórias.
- A ilha faz parte de um mundo com sete territórios. A expansão depende da população, da ocupação das casas e da disponibilidade de adultos.
- O diário acompanha fatos recentes sem alterar os sorteios. As trilhas, os estoques, as amizades e o aprendizado afetam a história. Os movimentos dos personagens no mapa são ilustrativos.
- As crises e os atributos são ficção. O bônus após uma pandemia é uma regra narrativa. A tabela de fatores em `servidor/parecer.js` veio de um experimento anterior com Qwen. O programa funciona sem carregar modelos de linguagem ou consultar serviços externos.

## Testes

```sh
node --test testes/origem.test.cjs
```

Os testes criam mundos temporários. Conferem os fundadores, o calendário, duas velocidades, o efeito do diário, a gravação e retomada, o painel local e a regra de apoio às famílias. Com a semente 42 e sem intervenções, o teste de 20 anos chega ao dia 7.300 com 26 moradores.

## Organização

| Caminho | Função |
| --- | --- |
| `iniciar.cjs` | Relógio, gravação e painel local |
| `servidor/ilha.js` | Criação, validação e avanço da partida |
| `servidor/mundo.js` e `servidor/aprender.js` | Famílias, relações e escolhas diárias |
| `servidor/natureza.js` e `servidor/heranca.js` | Fauna, reservas, características e ensino |
| `servidor/crises.js` e `servidor/parecer.js` | Eventos extraordinários e fatores fixos |
| `servidor/cronica.js` e `servidor/retrato.js` | Diário e resumo para o painel |
| `painel/` | Interface e mapa. A imagem `atlas.webp` vem do painel do ØRIGEM 01.6.6. |
| `testes/` | Verificações automáticas com o Node.js |
