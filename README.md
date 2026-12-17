# Irisée CSS

Un petit framework CSS en français, avec un thème clair et un thème sombre, et un fichier JavaScript facultatif. Sans dépendance ni compilation. Les classes commencent par `ir-`, les variables par `--ir-`.

## Utilisation

Avec le CDN jsDelivr :

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/galrix/irisee@1.0.0/css/irisee.css">
<!-- facultatif, dans le <head>, sans defer -->
<script src="https://cdn.jsdelivr.net/gh/galrix/irisee@1.0.0/js/irisee.js"></script>
```

Ou copiez `css/irisee.css` et `js/irisee.js` dans votre projet.

Gardez le numéro de version dans le lien : vos sites ne changeront pas quand le framework évoluera.

## Contenu

- **Style** : boutons, cartes, grille, navigation, menu mobile, alertes, tableaux, formulaires, fenêtre modale, onglets, étapes, utilitaires d'espacement.
- **JavaScript** : bouton clair/sombre, erreurs de formulaire, alertes fermables, menu mobile, fenêtre modale, tri de tableau, onglets, formulaire par étapes.

## Personnaliser

Chargez votre feuille après le framework et redéfinissez les variables :

```css
:root { --ir-color-primary: light-dark(#0f766e, #2dd4bf); }
```

Le thème suit le système. Pour le forcer : `<html data-theme="light">` ou `"dark"`.

## Documentation et démos

En ligne : <https://galrix.github.io/irisee/>. Ou ouvrez ces fichiers dans un navigateur :

- `css/documentation.html` : toutes les classes, avec le code à écrire
- `css/index.html` : démo principale
- `css/variantes.html` : les variantes
- `css/inscription.html` : inscription par étapes (démo, rien n'est envoyé)

## Navigateurs

Il faut un navigateur de 2024 ou plus récent (`light-dark()`). Testé avec Chrome et Firefox ; pas encore avec Safari ni un vrai téléphone.

## Licence

[MIT](LICENSE). La démo contient une icône de [Bootstrap Icons](https://icons.getbootstrap.com/) (MIT).
