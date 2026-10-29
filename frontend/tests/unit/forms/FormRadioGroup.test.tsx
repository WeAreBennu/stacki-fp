import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FormRadioGroup } from '@/components/forms/FormRadioGroup';

describe('FormRadioGroup', () => {
  const options = [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' },
  ];

  const defaultProps = {
    label: 'Test Radio Group',
    name: 'testRadioGroup',
    value: '',
    onChange: vi.fn(),
    options,
  };

  it('should render with label', () => {
    render(<FormRadioGroup {...defaultProps} />);
    expect(screen.getByText('Test Radio Group')).toBeInTheDocument();
  });

  it('should render all radio options', () => {
    render(<FormRadioGroup {...defaultProps} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
  });

  it('should render option labels', () => {
    render(<FormRadioGroup {...defaultProps} />);
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();
  });

  it('should have no option selected by default', () => {
    render(<FormRadioGroup {...defaultProps} value="" />);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    radios.forEach(radio => {
      expect(radio.checked).toBe(false);
    });
  });

  it('should show selected option', () => {
    render(<FormRadioGroup {...defaultProps} value="option2" />);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    
    expect(radios[0].checked).toBe(false);
    expect(radios[1].checked).toBe(true);
    expect(radios[2].checked).toBe(false);
  });

  it('should call onChange when option is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormRadioGroup {...defaultProps} onChange={onChange} />);
    
    const radios = screen.getAllByRole('radio');
    await user.click(radios[1]);
    
    expect(onChange).toHaveBeenCalledWith('option2');
  });

  it('should allow changing selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormRadioGroup {...defaultProps} value="option1" onChange={onChange} />);
    
    const radios = screen.getAllByRole('radio');
    await user.click(radios[2]);
    
    expect(onChange).toHaveBeenCalledWith('option3');
  });

  it('should show required asterisk when required', () => {
    render(<FormRadioGroup {...defaultProps} required />);
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('should show help text when provided', () => {
    render(<FormRadioGroup {...defaultProps} helpText="Help text" />);
    const helpButton = screen.getByRole('button', { name: /help/i });
    expect(helpButton).toBeInTheDocument();
  });

  it('should show error message when provided', () => {
    render(<FormRadioGroup {...defaultProps} error="Error message" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('should be keyboard navigable', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormRadioGroup {...defaultProps} onChange={onChange} />);
    
    const firstRadio = screen.getAllByRole('radio')[0];
    firstRadio.focus();
    await user.keyboard(' ');
    
    expect(onChange).toHaveBeenCalledWith('option1');
  });

  it('should handle single option', () => {
    const singleOption = [{ value: 'only', label: 'Only Option' }];
    render(<FormRadioGroup {...defaultProps} options={singleOption} />);
    
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(1);
    expect(screen.getByText('Only Option')).toBeInTheDocument();
  });

  it('should handle empty options array', () => {
    render(<FormRadioGroup {...defaultProps} options={[]} />);
    const radios = screen.queryAllByRole('radio');
    expect(radios).toHaveLength(0);
  });

  it('should preserve radio values correctly', () => {
    render(<FormRadioGroup {...defaultProps} />);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    
    expect(radios[0].value).toBe('option1');
    expect(radios[1].value).toBe('option2');
    expect(radios[2].value).toBe('option3');
  });

  it('shows option labels as written, in sentence case', () => {
    const lowercaseOptions = [
      { value: 'test', label: 'test label' },
    ];
    render(<FormRadioGroup {...defaultProps} options={lowercaseOptions} />);
    
    const label = screen.getByText('test label');
    expect(label).not.toHaveClass('capitalize');
  });
});
