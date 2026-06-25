import type { App, DirectiveBinding } from 'vue'

interface ClickOutsideElement extends HTMLElement {
    _clickOutsideHandler: (event: MouseEvent) => void
}

export const clickOutside = {
    mounted(el: ClickOutsideElement, binding: DirectiveBinding) {
        el._clickOutsideHandler = (event: MouseEvent) => {
            if (!el.contains(event.target as Node)) {
                binding.value()
            }
        }
        document.addEventListener('mousedown', el._clickOutsideHandler)
    },
    unmounted(el: ClickOutsideElement) {
        document.removeEventListener('mousedown', el._clickOutsideHandler)
    }
}

export function registerClickOutside(app: App) {
    app.directive('click-outside', clickOutside)
}