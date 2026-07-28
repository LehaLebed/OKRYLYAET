'use client';

import type { FormHTMLAttributes, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

type FormAction = FormHTMLAttributes<HTMLFormElement>['action'];

type FormProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'action'> & {
  action?: FormAction;
  children: ReactNode;
  onDirtyChange?: (dirty: boolean) => void;
  warnOnDiscard?: boolean;
};

/**
 * Canonical client-side form shell. It only manages interaction state; domain
 * validation and persistence remain at the server action boundary.
 */
export function Form({ children, className, onChange, onDirtyChange, onReset, onSubmit, warnOnDiscard = true, ...props }: FormProps) {
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function markDirty() {
    if (!dirty) {
      setDirty(true);
      onDirtyChange?.(true);
    }
  }

  function clearDirty() {
    if (dirty) {
      setDirty(false);
      onDirtyChange?.(false);
    }
  }

  useEffect(() => {
    if (!warnOnDiscard || !dirty) return undefined;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const interceptNavigation = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!target || target.getAttribute('target') === '_blank' || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!window.confirm('Есть несохранённые изменения. Покинуть страницу без сохранения?')) event.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('click', interceptNavigation, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('click', interceptNavigation, true);
    };
  }, [dirty, warnOnDiscard]);

  return <form {...props} className={`ui-form${className ? ` ${className}` : ''}`} data-dirty={dirty || undefined} onChange={(event) => { markDirty(); onChange?.(event); }} onReset={(event) => { clearDirty(); onReset?.(event); }} onSubmit={(event) => { clearDirty(); onSubmit?.(event); }} ref={formRef}>{children}</form>;
}

export function FormSection({ children, className, collapsible = false, defaultOpen = true, description, title }: { children: ReactNode; className?: string; collapsible?: boolean; defaultOpen?: boolean; description?: ReactNode; title: string }) {
  if (collapsible) return <details className={`ui-form-section${className ? ` ${className}` : ''}`} open={defaultOpen}><summary><span>{title}</span>{description ? <small>{description}</small> : null}</summary><div className="ui-form-section__body">{children}</div></details>;
  return <section className={`ui-form-section${className ? ` ${className}` : ''}`}><header><h3>{title}</h3>{description ? <p>{description}</p> : null}</header><div className="ui-form-section__body">{children}</div></section>;
}

export function FormGrid({ children, columns = 1, className }: { children: ReactNode; columns?: 1 | 2; className?: string }) {
  return <div className={`ui-form-grid ui-form-grid--${columns}${className ? ` ${className}` : ''}`}>{children}</div>;
}

export function StickyFormActions({ cancel, children, className, saveLabel = 'Сохранить', saveAndCloseLabel }: { cancel?: ReactNode; children?: ReactNode; className?: string; saveLabel?: string; saveAndCloseLabel?: string }) {
  return <footer className={`ui-form-actions${className ? ` ${className}` : ''}`}><span aria-live="polite" className="ui-form-actions__state"><span className="ui-form-actions__saved">Изменения сохранены</span><span className="ui-form-actions__dirty">Есть несохранённые изменения</span></span><div>{cancel}{children ?? <><button className="ui-button ui-button--secondary" name="intent" type="submit" value="save">{saveLabel}</button>{saveAndCloseLabel ? <button className="ui-button ui-button--primary" name="intent" type="submit" value="save-and-close">{saveAndCloseLabel}</button> : null}</>}</div></footer>;
}
