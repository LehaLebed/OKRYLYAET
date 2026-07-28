'use client';

import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

import { useFormContext } from './form';

const join = (...names: Array<string | undefined | false>) => names.filter(Boolean).join(' ');

type FieldControlProps = {
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'false' | 'true' | 'grammar' | 'spelling';
  id?: string;
};

export function RequiredMark() {
  return (
    <span aria-label="Обязательное поле" className="ui-field__required">
      *
    </span>
  );
}

export function OptionalMark() {
  return <span className="ui-field__optional">Необязательно</span>;
}

export function FormLabel({
  children,
  htmlFor,
  optional = false,
  required = false,
}: {
  children: ReactNode;
  htmlFor: string;
  optional?: boolean;
  required?: boolean;
}) {
  return (
    <label className="ui-field__label" htmlFor={htmlFor}>
      {children}
      {required ? <RequiredMark /> : null}
      {optional ? <OptionalMark /> : null}
    </label>
  );
}

export function FieldMessage({
  children,
  id,
  tone = 'helper',
}: {
  children: ReactNode;
  id?: string;
  tone?: 'helper' | 'warning' | 'success' | 'error';
}) {
  return (
    <p
      className={`ui-field__message ui-field__message--${tone}`}
      id={id}
      role={tone === 'error' ? 'alert' : undefined}
    >
      {children}
    </p>
  );
}

export function FormField({
  children,
  className,
  description,
  error,
  id,
  label,
  name,
  optional = false,
  required = false,
  success,
  validationMessage,
  warning,
}: {
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  error?: ReactNode;
  id: string;
  label: ReactNode;
  name?: string;
  optional?: boolean;
  required?: boolean;
  success?: ReactNode;
  validationMessage?: string;
  warning?: ReactNode;
}) {
  const { errors } = useFormContext();
  const contextError = errors[id]?.[0] ?? (name ? errors[name]?.[0] : undefined);
  const errorMessage = error ?? contextError;
  const message = errorMessage ?? warning ?? success;
  const messageTone = errorMessage ? 'error' : warning ? 'warning' : success ? 'success' : 'helper';
  const descriptionId = description ? `${id}-description` : undefined;
  const messageId = message ? `${id}-${errorMessage ? 'error' : 'message'}` : undefined;
  const plainLabel = typeof label === 'string' ? label : 'это поле';

  let control = children;
  if (isValidElement(children)) {
    const child = children as ReactElement<FieldControlProps>;
    const describedBy = join(
      child.props['aria-describedby'],
      descriptionId,
      messageId,
    );
    control = cloneElement(child, {
      'aria-describedby': describedBy || undefined,
      'aria-invalid': errorMessage ? true : child.props['aria-invalid'],
      id: child.props.id ?? id,
    });
  }

  return (
    <div
      className={join(
        'ui-field',
        Boolean(errorMessage) && 'has-error',
        Boolean(warning) && 'has-warning',
        Boolean(success) && 'has-success',
        className,
      )}
      data-field-label={plainLabel}
      data-form-field
      data-validation-message={validationMessage}
    >
      <FormLabel htmlFor={id} optional={optional} required={required}>
        {label}
      </FormLabel>
      {description ? (
        <p className="ui-field__description" id={descriptionId}>
          {description}
        </p>
      ) : null}
      {control}
      {message ? (
        <FieldMessage id={messageId} tone={messageTone}>
          {message}
        </FieldMessage>
      ) : null}
    </div>
  );
}
