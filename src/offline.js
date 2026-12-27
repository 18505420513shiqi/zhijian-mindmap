import { createView } from './view'
createView()(JSON.parse(document.querySelector('#data').textContent))
