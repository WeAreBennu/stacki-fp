// FormMetadata component tests

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormMetadata } from '@/components/dev/FormMetadata';

describe('FormMetadata', () => {
  it('renders form name input', () => {
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    
    render(
      <FormMetadata
        name=""
        description=""
        onNameChange={onNameChange}
        onDescriptionChange={onDescriptionChange}
      />
    );
    
    expect(screen.getByLabelText(/form name/i)).toBeInTheDocument();
  });

  it('renders form description textarea', () => {
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    
    render(
      <FormMetadata
        name=""
        description=""
        onNameChange={onNameChange}
        onDescriptionChange={onDescriptionChange}
      />
    );
    
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
  });

  it('displays current name value', () => {
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    
    render(
      <FormMetadata
        name="Test Form"
        description=""
        onNameChange={onNameChange}
        onDescriptionChange={onDescriptionChange}
      />
    );
    
    expect(screen.getByDisplayValue('Test Form')).toBeInTheDocument();
  });

  it('displays current description value', () => {
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    
    render(
      <FormMetadata
        name=""
        description="Test description"
        onNameChange={onNameChange}
        onDescriptionChange={onDescriptionChange}
      />
    );
    
    expect(screen.getByDisplayValue('Test description')).toBeInTheDocument();
  });

  it('calls onNameChange when name is edited', async () => {
    const user = userEvent.setup();
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    
    render(
      <FormMetadata
        name=""
        description=""
        onNameChange={onNameChange}
        onDescriptionChange={onDescriptionChange}
      />
    );
    
    const nameInput = screen.getByLabelText(/form name/i);
    await user.type(nameInput, 'New Form');
    
    expect(onNameChange).toHaveBeenCalled();
    expect(onNameChange).toHaveBeenCalledWith('N');
  });

  it('renders document number and revision inputs', () => {
    render(
      <FormMetadata
        name=""
        description=""
        documentNumber=""
        documentRevision=""
        onNameChange={vi.fn()}
        onDescriptionChange={vi.fn()}
        onDocumentNumberChange={vi.fn()}
        onDocumentRevisionChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/document number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/revision/i)).toBeInTheDocument();
  });

  it('displays current document number and revision values', () => {
    render(
      <FormMetadata
        name=""
        description=""
        documentNumber="FM-1234"
        documentRevision="A"
        onNameChange={vi.fn()}
        onDescriptionChange={vi.fn()}
        onDocumentNumberChange={vi.fn()}
        onDocumentRevisionChange={vi.fn()}
      />
    );

    expect(screen.getByDisplayValue('FM-1234')).toBeInTheDocument();
    expect(screen.getByDisplayValue('A')).toBeInTheDocument();
  });

  it('calls onDocumentNumberChange and onDocumentRevisionChange when edited', async () => {
    const user = userEvent.setup();
    const onDocumentNumberChange = vi.fn();
    const onDocumentRevisionChange = vi.fn();

    render(
      <FormMetadata
        name=""
        description=""
        documentNumber=""
        documentRevision=""
        onNameChange={vi.fn()}
        onDescriptionChange={vi.fn()}
        onDocumentNumberChange={onDocumentNumberChange}
        onDocumentRevisionChange={onDocumentRevisionChange}
      />
    );

    await user.type(screen.getByLabelText(/document number/i), 'F');
    await user.type(screen.getByLabelText(/^revision/i), 'A');

    expect(onDocumentNumberChange).toHaveBeenCalledWith('F');
    expect(onDocumentRevisionChange).toHaveBeenCalledWith('A');
  });

  it('calls onDescriptionChange when description is edited', async () => {
    const user = userEvent.setup();
    const onNameChange = vi.fn();
    const onDescriptionChange = vi.fn();
    
    render(
      <FormMetadata
        name=""
        description=""
        onNameChange={onNameChange}
        onDescriptionChange={onDescriptionChange}
      />
    );
    
    const descInput = screen.getByLabelText(/description/i);
    await user.type(descInput, 'Test');
    
    expect(onDescriptionChange).toHaveBeenCalled();
  });
});
