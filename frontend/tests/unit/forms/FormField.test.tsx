import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import FormField from '@/components/forms/FormField';

describe('FormField', () => {
  it('should render label', () => {
    render(
      <FormField label="Test Label" name="test">
        <input />
      </FormField>
    );

    expect(screen.getByText('Test Label')).toBeInTheDocument();
  });

  it('should show required asterisk when required=true', () => {
    render(
      <FormField label="Test Label" name="test" required>
        <input />
      </FormField>
    );

    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('should not show required asterisk when required=false', () => {
    render(
      <FormField label="Test Label" name="test" required={false}>
        <input />
      </FormField>
    );

    expect(screen.queryByText('*')).not.toBeInTheDocument();
  });

  it('should render children', () => {
    render(
      <FormField label="Test Label" name="test">
        <input data-testid="test-input" />
      </FormField>
    );

    expect(screen.getByTestId('test-input')).toBeInTheDocument();
  });

  it('should show help tooltip when helpText provided', () => {
    render(
      <FormField label="Test Label" name="test" helpText="Help text">
        <input />
      </FormField>
    );

    const helpButton = screen.getByRole('button', { name: /help/i });
    expect(helpButton).toBeInTheDocument();
  });

  it('should not show help tooltip when helpText is undefined', () => {
    render(
      <FormField label="Test Label" name="test">
        <input />
      </FormField>
    );

    const helpButton = screen.queryByRole('button', { name: /help/i });
    expect(helpButton).not.toBeInTheDocument();
  });

  it('should show error message when error provided', () => {
    render(
      <FormField label="Test Label" name="test" error="Error message">
        <input />
      </FormField>
    );

    expect(screen.getByText('Error message')).toBeInTheDocument();
  });

  it('should not show error message when error is undefined', () => {
    render(
      <FormField label="Test Label" name="test">
        <input />
      </FormField>
    );

    const errorText = screen.queryByRole('alert');
    expect(errorText).not.toBeInTheDocument();
  });

  it('should have proper ARIA labels', () => {
    render(
      <FormField label="Test Label" name="test" error="Error message">
        <input id="test" />
      </FormField>
    );

    const label = screen.getByText('Test Label');
    expect(label).toHaveAttribute('for', 'test');

    const errorMessage = screen.getByText('Error message');
    expect(errorMessage).toHaveAttribute('id', 'test-error');
  });

  it('should associate error with input via aria-describedby', () => {
    render(
      <FormField label="Test Label" name="test" error="Error message">
        <input id="test" aria-describedby="test-error" />
      </FormField>
    );

    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-describedby', 'test-error');
  });
});
