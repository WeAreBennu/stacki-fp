import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FormSelect } from '@/components/forms/FormSelect';

describe('FormSelect', () => {
  const options = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
  ];

  const defaultProps = {
    label: 'Test Select',
    name: 'testSelect',
    value: '',
    onChange: vi.fn(),
    options,
  };

  it('should render with label', () => {
    render(<FormSelect {...defaultProps} />);
    expect(screen.getByText('Test Select')).toBeInTheDocument();
  });

  it('should render all options', () => {
    render(<FormSelect {...defaultProps} />);
    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    
    expect(screen.getByRole('option', { name: 'Option 1' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 2' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 3' })).toBeInTheDocument();
  });

  it('should display placeholder option when provided', () => {
    render(<FormSelect {...defaultProps} placeholder="Select an option" />);
    expect(screen.getByRole('option', { name: 'Select an option' })).toBeInTheDocument();
  });

  it('should not display placeholder when not provided', () => {
    render(<FormSelect {...defaultProps} />);
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(3);
  });

  it('should display current value', () => {
    render(<FormSelect {...defaultProps} value="option2" />);
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(select.value).toBe('option2');
  });

  it('should call onChange when selection changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormSelect {...defaultProps} onChange={onChange} />);
    
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'option2');
    
    expect(onChange).toHaveBeenCalledWith('option2');
  });

  it('should show required asterisk when required', () => {
    render(<FormSelect {...defaultProps} required />);
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('should show help text when provided', () => {
    render(<FormSelect {...defaultProps} helpText="Help text" />);
    const helpButton = screen.getByRole('button', { name: /help/i });
    expect(helpButton).toBeInTheDocument();
  });

  it('should show error message when provided', () => {
    render(<FormSelect {...defaultProps} error="Error message" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('should handle empty options array', () => {
    render(<FormSelect {...defaultProps} options={[]} />);
    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    const options = screen.queryAllByRole('option');
    expect(options).toHaveLength(0);
  });

  it('should handle single option', () => {
    const singleOption = [{ value: 'only', label: 'Only Option' }];
    render(<FormSelect {...defaultProps} options={singleOption} />);
    expect(screen.getByRole('option', { name: 'Only Option' })).toBeInTheDocument();
  });

  it('should preserve option values correctly', () => {
    render(<FormSelect {...defaultProps} />);
    const option1 = screen.getByRole('option', { name: 'Option 1' }) as HTMLOptionElement;
    const option2 = screen.getByRole('option', { name: 'Option 2' }) as HTMLOptionElement;
    
    expect(option1.value).toBe('option1');
    expect(option2.value).toBe('option2');
  });

  it('should handle placeholder with empty value', () => {
    render(<FormSelect {...defaultProps} placeholder="Choose..." value="" />);
    const placeholderOption = screen.getByRole('option', { name: 'Choose...' }) as HTMLOptionElement;
    expect(placeholderOption.value).toBe('');
  });
});
