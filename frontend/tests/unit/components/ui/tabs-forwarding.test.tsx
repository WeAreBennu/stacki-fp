import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

// Separate file: React dedupes unknown-prop warnings per module instance,
// so this must be the first render that could emit the warning.
describe('TabsContent prop forwarding', () => {
  it('does not forward onValueChange from Tabs onto the panel div', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Content A</TabsContent>
      </Tabs>
    );

    const messages = errorSpy.mock.calls.map((args) => args.map(String).join(' '));
    expect(messages.some((message) => message.includes('onValueChange'))).toBe(false);
    errorSpy.mockRestore();
  });
});
