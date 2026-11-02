// Form Metadata Editor
// Edit form name and description

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { eyebrow } from '@/components/ui/traveler';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface FormMetadataProps {
  name: string;
  description: string;
  documentNumber?: string;
  documentRevision?: string;
  onNameChange: (name: string) => void;
  onDescriptionChange: (description: string) => void;
  onDocumentNumberChange?: (documentNumber: string) => void;
  onDocumentRevisionChange?: (documentRevision: string) => void;
}

export function FormMetadata({
  name,
  description,
  documentNumber = '',
  documentRevision = '',
  onNameChange,
  onDescriptionChange,
  onDocumentNumberChange,
  onDocumentRevisionChange,
}: FormMetadataProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <p className={eyebrow}>Form</p>
        <CardTitle>Form details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="name">
            Form name
            <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g., Build sheet"
          />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Brief description of this form"
            rows={3}
          />
        </div>
        <div>
          <Label htmlFor="documentNumber">Document number</Label>
          <Input
            id="documentNumber"
            className="font-mono"
            value={documentNumber}
            onChange={(e) => onDocumentNumberChange?.(e.target.value)}
            placeholder="e.g., FM-1234"
          />
        </div>
        <div>
          <Label htmlFor="documentRevision">Revision</Label>
          <Input
            id="documentRevision"
            className="font-mono"
            value={documentRevision}
            onChange={(e) => onDocumentRevisionChange?.(e.target.value)}
            placeholder="e.g., A"
          />
        </div>
      </CardContent>
    </Card>
  );
}
