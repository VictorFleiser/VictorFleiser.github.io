# VictorFleiser.github.io
Presentation website of my projects

Each project in `projects.json` can include any of these optional URL fields:

- `link`: shown as "View Repo"
- `report`: shown as "View project report"
- `slides`: shown as "View presentation slides"

Only fields with a non-empty URL are displayed, so a project can show one, several, or no links.

## Languages

The site interface translations are stored in `translations.js`, keyed by language code. To add a language, add its display name and flag to `SITE_LANGUAGES`, then add the translated interface strings to `SITE_TRANSLATIONS`.

Each project's `title` and `description` in `projects.json` are objects keyed by language code, for example:

```json
"title": {
  "en": "Project title",
  "fr": "Titre du projet"
},
"description": {
  "en": "Project description.",
  "fr": "Description du projet."
}
```

Add the same language codes to these project fields when extending the available languages. Missing project translations fall back to English.
