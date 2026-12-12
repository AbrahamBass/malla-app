export function confirmDialogConfirmButton(): HTMLButtonElement {
  return document.body.querySelector<HTMLButtonElement>('.confirm-dialog button.ant-btn-primary')!;
}

export function confirmDialogCancelButton(): HTMLButtonElement {
  return document.body.querySelector<HTMLButtonElement>(
    '.confirm-dialog button:not(.ant-btn-primary)',
  )!;
}
