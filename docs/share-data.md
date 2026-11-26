---
title: Share Data Between Components
group: Guides
order: 100
---

To share data between parts of your app that don't know about each other, keep it in one module and [`emit`](/docs/events#emit-send-your-own-events) an event every time it changes.

## The shared module

```js title="services/todos.js"
import helpers from "olum-helpers";

const { emit } = helpers;

export const TODOS_CHANGED = "todos:changed";

let todos = [];

export const getTodos = () => todos;

export const addTodo = (title) => {
  todos = [...todos, { id: Date.now(), title }];
  emit(TODOS_CHANGED, todos);
};

export const removeTodo = (id) => {
  todos = todos.filter((todo) => todo.id !== id);
  emit(TODOS_CHANGED, todos);
};
```

- The data lives in **one** place, and only this module changes it.
- Every change sends `TODOS_CHANGED`, with the new list as its data.
- Exporting the event name avoids typos: everyone listens to the same constant.

## One part changes the data

```js title="add-todo.js"
import { addTodo } from "./services/todos.js";

$("form").on("submit", (e) => {
  e.preventDefault();
  addTodo($("input").value);
  $("input").value = "";
});
```

## Another part listens

```js title="todo-list.js"
import { getTodos, TODOS_CHANGED } from "./services/todos.js";

const render = (todos) => {
  $("ul").innerHTML = todos.map((todo) => `<li>${todo.title}</li>`).join("");
};

render(getTodos());                                 // what's there already
window.on(TODOS_CHANGED, (e) => render(e.detail));  // every change after
```

Render once with `getTodos()` first: the listener only hears **future** changes.

:::danger
`innerHTML` with text a user typed lets them inject HTML. Use `textContent`, or escape the text, when the data comes from users.
:::

## In React

Add the listener in `useEffect` and remove it in the cleanup:

```jsx title="Todos.jsx"
import { useEffect, useState } from "react";
import { getTodos, removeTodo, TODOS_CHANGED } from "./services/todos.js";

export default function Todos() {
  const [todos, setTodos] = useState(getTodos);

  useEffect(() => {
    const update = (e) => setTodos(e.detail);
    window.on(TODOS_CHANGED, update);
    return () => window.off(TODOS_CHANGED, update);
  }, []);

  return (
    <ul>
      {todos.map((todo) => (
        <li key={todo.id}>
          {todo.title} <button onClick={() => removeTodo(todo.id)}>x</button>
        </li>
      ))}
    </ul>
  );
}
```

```jsx title="Todos.jsx"
// ✗ adds one more listener on every render, and never removes any
window.on(TODOS_CHANGED, () => setTodos(getTodos()));
```

## In Olum

Same idea with [`onMount`](/docs/core/lifecycle):

```html title="TodoList.html"
<script>
  import { onMount } from "olum";
  import { getTodos, TODOS_CHANGED } from "../services/todos.js";

  const state = { todos: getTodos() };

  onMount(() => {
    const update = (e) => (state.todos = e.detail);
    window.on(TODOS_CHANGED, update);
    return () => window.off(TODOS_CHANGED, update);
  });
</script>

<ul>
  <for each="todo of state.todos" key="todo.id">
    <li>{todo.title}</li>
  </for>
</ul>
```

For bigger Olum apps, the [global store](/docs/store/global-store) does this for you, and updates only what changed.

## Good to know

- Replace the data (`todos = [...todos, todo]`) rather than changing it in place. React and other libraries see a new array as a change.
- A listener added by a part of the page that's later removed must be removed too (`window.off`), or it keeps running.
- The data lives in memory, so a page reload starts it over. Save it to `localStorage` or your server if it must survive.
