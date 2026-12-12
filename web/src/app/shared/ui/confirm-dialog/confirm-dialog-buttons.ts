export function confirmDialogConfirmButton(): HTMLButtonElement {
  return document.body.querySelector<HTMLButtonElement>(
    '.confirm-dialog .ant-modal-footer button.ant-btn-primary',
  )!;
}

export function confirmDialogCancelButton(): HTMLButtonElement {
  return document.body.querySelector<HTMLButtonElement>(
    '.confirm-dialog .ant-modal-footer button:not(.ant-btn-primary)',
  )!;
}
