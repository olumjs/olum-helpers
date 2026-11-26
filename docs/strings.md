---
title: String Methods
group: Utilities
order: 50
---

Olum Helpers adds three short methods to every string: `upper()`, `lower()` and `cap()`.

```js title="app.js"
"simple text".upper();   // "SIMPLE TEXT"
"SIMPLE TEXT".lower();   // "simple text"
"simple text".cap();     // "Simple Text"
```

| Method | Same as | Result |
|--------|---------|--------|
| `.upper()` | `.toUpperCase()` | every letter uppercase |
| `.lower()` | `.toLowerCase()` | every letter lowercase |
| `.cap()` | (new) | first letter of each word uppercase, the rest lowercase |

## How cap() splits words

`cap()` lowercases the whole string first, then uppercases the first letter after each **space**:

```js title="app.js"
"hello world".cap();   // "Hello World"
"HELLO WORLD".cap();   // "Hello World"
"iPhone pro".cap();    // "Iphone Pro"   the rest of each word is lowercased
"jean-luc".cap();      // "Jean-luc"     only a space starts a new word
```

## Good to know

- Like every string method, they return a **new** string. The original stays the same.
- They're on every string as soon as `olum-helpers` is imported, including strings you get from inputs or APIs: `input.value.cap()`.
- Strings get one more method, `.trans()`, once you set up [translations](/docs/translations).
