export function sliderControl(
  id: string,
  label: string,
  min: number,
  max: number,
  step: number,
  value: number,
  unit = '',
): string {
  return `
    <label>${label} <span class="value" id="${id}-val">${value}${unit}</span>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" />
    </label>`
}

export function numberControl(id: string, label: string, value: number, step = 0.01, min = 0): string {
  return `
    <label>${label}
      <input type="number" id="${id}" min="${min}" step="${step}" value="${value}" />
    </label>`
}

export function statBlock(id: string, label: string, value = '—'): string {
  return `<div class="stat" id="${id}-wrap">${label}: <strong id="${id}">${value}</strong></div>`
}

export function buttonRow(buttons: { id: string; label: string; className?: string }[]): string {
  return buttons
    .map((b) => `<button class="${b.className ?? 'secondary'}" id="${b.id}">${b.label}</button>`)
    .join('')
}

export function presetButtons(presets: { id: string; label: string; data: string }[]): string {
  return `<div class="preset-buttons">${presets
    .map((p) => `<button class="secondary" data-preset="${p.data}" id="${p.id}">${p.label}</button>`)
    .join('')}</div>`
}

export function challengeToggle(id = 'challenge-mode'): string {
  return `
    <label class="toggle-row">
      <input type="checkbox" id="${id}" />
      <span>Predict first — hide answers until I guess</span>
    </label>`
}
