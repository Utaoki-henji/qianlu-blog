import { duration, motionDistance } from '../components/portfolio/lib/motion';
import { movePanel, playFrames, stopPanel } from './panel';

/** 两个公开表单共用提交、校验和读屏反馈；具体校验与成功清空规则由各表单决定。 */
export function formFeedback(form: HTMLFormElement) {
  const status = form.querySelector<HTMLElement>('[role="status"]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  // 读屏只播报固定的 status。视觉提示跟随错误字段，窄屏上无需滚回表单底部。
  const hint = document.createElement('span');
  hint.className = 'form-error-hint';
  hint.setAttribute('aria-hidden', 'true');
  let invalid: HTMLElement | null = null;
  let restoreSubmit = false;

  function setStatus(text = '', state: 'ok' | 'error' | '' = '', name?: string) {
    const previous = invalid;
    stopPanel(status);
    invalid?.removeAttribute('aria-invalid');
    invalid?.removeAttribute('aria-describedby');
    status.textContent = text;
    status.dataset.state = state;
    invalid = name ? form.querySelector<HTMLElement>('[name="' + name + '"]') : null;
    status.toggleAttribute('data-field-error', !!invalid);
    if (invalid) {
      invalid.setAttribute('aria-invalid', 'true');
      invalid.setAttribute('aria-describedby', status.id);
      hint.textContent = text;
      if (previous !== invalid) {
        if (hint.previousElementSibling !== invalid) {
          stopPanel(hint);
          invalid.after(hint);
        }
        movePanel(hint, true, { fold: true, from: 'translateY(' + motionDistance(-3) + 'px)' });
      }
      // 避免校验后的滚动补间与继续输入、快速重试相互抢位。
      invalid.focus({ preventScroll: true });
      invalid.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } else {
      if (previous) movePanel(hint, false, {
        fold: true, from: 'translateY(' + motionDistance(-3) + 'px)', done: () => hint.remove()
      });
      if (text) playFrames(status, [
        { opacity: .5, transform: 'translateY(' + motionDistance(4) + 'px)' },
        { opacity: 1, transform: 'none' }
      ], duration.base, 'enter');
    }
  }

  form.addEventListener('input', event => {
    if (status.textContent && (!invalid || event.target === invalid)) setStatus();
  });

  function setBusy(busy: boolean) {
    if (busy) {
      restoreSubmit = document.activeElement === submit;
      setStatus();
    }
    submit.disabled = busy;
    const label = submit.querySelector(busy ? '.submit-label > :last-child' : '.submit-label > :first-child');
    if (label?.textContent) submit.setAttribute('aria-label', label.textContent);
    form.setAttribute('aria-busy', String(busy));
    // Disabling an active button sends focus to the body in Chromium.
    // Respect a move to another input while the request is outstanding.
    if (!busy && restoreSubmit && document.activeElement === document.body) {
      submit.focus({ preventScroll: true });
    }
  }

  return { setStatus, setBusy, submit };
}
