// All persistent elements are mounted in index.html before boot.
export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error('Missing element #' + id)
  return node as T
}
