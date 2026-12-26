# Samsara RPG

RPG de texto narrativo, sem atributos nem dados. Roda inteiro no navegador, com a sua chave da OpenRouter.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `rpg-samsara`), público no plano gratuito.
2. Nesta pasta:
   ```
   git init -b main
   git add .
   git commit -m "Samsara RPG"
   git remote add origin https://github.com/SEU_USUARIO/rpg-samsara.git
   git push -u origin main
   ```
3. No repositório: **Settings > Pages > Deploy from a branch > main / (root)**.
4. Em alguns minutos o app abre em `https://SEU_USUARIO.github.io/rpg-samsara/`.

## Ou publicar na Vercel

Em vercel.com, **Add New > Project**, importe o repositório e deixe o preset "Other", sem comando de build.

## Usar no celular

1. Abra o endereço publicado.
2. Android (Chrome): menu > **Instalar app**. iPhone (Safari): Compartilhar > **Adicionar à Tela de Início**.
3. Em **Config**, cole a API key. Em **Mundos**, crie uma campanha.

## Testar no computador

```
npx --yes serve .
```

Abrir o `index.html` direto do disco não funciona (módulos e service worker exigem um servidor).

## Cuidados

- A chave fica no `localStorage`. Use uma chave exclusiva com limite de gasto. No GitHub Pages, outras páginas do mesmo `SEU_USUARIO.github.io` enxergam esse armazenamento.
- Campanhas ficam no navegador de cada aparelho. Para passar do celular ao PC, exporte o JSON e importe no outro.
- Limpar os dados do navegador apaga tudo. Exporte de vez em quando.
- Jogar exige internet: a IA roda na OpenRouter.

## Testes

```
node --test
```
