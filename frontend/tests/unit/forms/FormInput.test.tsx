import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FormInput } from '@/components/forms/FormInput';

describe('FormInput', () => {
  const defaultProps = {
    label: 'Test Input',
    name: 'testInput',
    value: '',
    onChange: vi.fn(),
  };

  it('should render with label', () => {
    render(<FormInput {...defaultProps} />);
    expect(screen.getByText('Test Input')).toBeInTheDocument();
  });

  it('should render text input by default', () => {
    render(<FormInput {...defaultProps} />);
    const input = screen.getByRole('textbox');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'text');
  });

  it('should render number input when type is number', () => {
    render(<FormInput {...defaultProps} type="number" value={0} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'number');
  });

  it('should render email input when type is email', () => {
    render(<FormInput {...defaultProps} type="email" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('type', 'email');
  });

  it('should display current value', () => {
    render(<FormInput {...defaultProps} value="test value" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('test value');
  });

  it('should call onChange with string value for text input', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormInput {...defaultProps} onChange={onChange} />);
    
    const input = screen.getByRole('textbox');
    await user.type(input, 'a');
    
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('should call onChange with number value for number input', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormInput {...defaultProps} type="number" value={0} onChange={onChange} />);
    
    const input = screen.getByRole('spinbutton');
    await user.clear(input);
    await user.type(input, '5');
    
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it('should display placeholder', () => {
    render(<FormInput {...defaultProps} placeholder="Enter text" />);
    const input = screen.getByPlaceholderText('Enter text');
    expect(input).toBeInTheDocument();
  });

  it('should show required asterisk when required', () => {
    render(<FormInput {...defaultProps} required />);
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('should show help text when provided', () => {
    render(<FormInput {...defaultProps} helpText="Help text" />);
    const helpButton = screen.getByRole('button', { name: /help/i });
    expect(helpButton).toBeInTheDocument();
  });

  it('should show error message when provided', () => {
    render(<FormInput {...defaultProps} error="Error message" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('should support min attribute for number input', () => {
    render(<FormInput {...defaultProps} type="number" value={0} min={0} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('min', '0');
  });

  it('should support max attribute for number input', () => {
    render(<FormInput {...defaultProps} type="number" value={0} max={100} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('max', '100');
  });

  it('should support step attribute for number input', () => {
    render(<FormInput {...defaultProps} type="number" value={0} step={0.1} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('step', '0.1');
  });

  it('should handle empty string value', () => {
    render(<FormInput {...defaultProps} value="" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('');
  });

  it('should handle numeric value for text input', () => {
    render(<FormInput {...defaultProps} value={123} />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('123');
  });
  it('associates the label with the input so it has an accessible name', () => {
    render(<FormInput {...defaultProps} />);
    expect(screen.getByRole('textbox', { name: 'Test Input' })).toHaveAttribute('id', 'testInput');
  });

  it('marks the input invalid and links it to the error message', () => {
    render(<FormInput {...defaultProps} error="Error message" />);
    const input = screen.getByRole('textbox', { name: 'Test Input' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'testInput-error');
    expect(input).toHaveAccessibleDescription('Error message');
  });

  it('is not marked invalid without an error', () => {
    render(<FormInput {...defaultProps} />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('sets the native required and autocomplete attributes', () => {
    render(<FormInput {...defaultProps} required autoComplete="given-name" />);
    const input = screen.getByRole('textbox');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('autocomplete', 'given-name');
  });
});
