import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FormCheckbox } from '@/components/forms/FormCheckbox';

describe('FormCheckbox', () => {
  const defaultProps = {
    label: 'Test Checkbox',
    checked: false,
    onChange: vi.fn(),
  };

  it('should render with label', () => {
    render(<FormCheckbox {...defaultProps} />);
    expect(screen.getByText('Test Checkbox')).toBeInTheDocument();
  });

  it('should render unchecked by default', () => {
    render(<FormCheckbox {...defaultProps} checked={false} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();
  });

  it('should render checked when checked prop is true', () => {
    render(<FormCheckbox {...defaultProps} checked={true} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeChecked();
  });

  it('should call onChange with true when unchecked checkbox is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormCheckbox {...defaultProps} checked={false} onChange={onChange} />);
    
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    
    expect(onChange).toHaveBeenCalled();
    const [[firstArg]] = onChange.mock.calls;
    expect(firstArg).toBe(true);
  });

  it('should call onChange with false when checked checkbox is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormCheckbox {...defaultProps} checked={true} onChange={onChange} />);
    
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    
    expect(onChange).toHaveBeenCalled();
    const [[firstArg]] = onChange.mock.calls;
    expect(firstArg).toBe(false);
  });

  it('should show help text when provided', () => {
    render(<FormCheckbox {...defaultProps} helpText="Help text" />);
    const helpButtons = screen.getAllByRole('button');
    expect(helpButtons.length).toBeGreaterThan(0);
  });

  it('should not show help button when helpText is undefined', () => {
    render(<FormCheckbox {...defaultProps} />);
    const helpButton = screen.queryByRole('button');
    expect(helpButton).not.toBeInTheDocument();
  });

  it('should show error message when provided', () => {
    render(<FormCheckbox {...defaultProps} error="Error message" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('should not show error message when error is undefined', () => {
    render(<FormCheckbox {...defaultProps} />);
    const errorText = screen.queryByText(/error/i);
    expect(errorText).not.toBeInTheDocument();
  });

  it('should be keyboard accessible', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormCheckbox {...defaultProps} onChange={onChange} />);
    
    const checkbox = screen.getByRole('checkbox');
    checkbox.focus();
    await user.keyboard(' ');
    
    expect(onChange).toHaveBeenCalled();
  });

  it('should have proper layout with label and checkbox', () => {
    render(<FormCheckbox {...defaultProps} />);
    const checkbox = screen.getByRole('checkbox');
    const label = screen.getByText('Test Checkbox');
    
    expect(checkbox).toBeInTheDocument();
    expect(label).toBeInTheDocument();
  });

  it('should handle rapid toggling', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormCheckbox {...defaultProps} onChange={onChange} />);
    
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    await user.click(checkbox);
    await user.click(checkbox);
    
    expect(onChange).toHaveBeenCalledTimes(3);
  });
});
