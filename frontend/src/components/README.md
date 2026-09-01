# Component Architecture

## Atomic Design Structure

This project follows atomic design principles with layout components, molecules, and UI atoms.

## Layout Components

### Section
Basic semantic section wrapper.

```astro
---
import Section from '@/components/Section.astro';
---

<Section id="hero" class="bg-primary">
  <!-- content -->
</Section>
```

**Props:**
- `class?: string` - Additional CSS classes
- `id?: string` - Section ID for anchoring

### Container
Responsive container with max-width constraints.

```astro
---
import Container from '@/components/Container.astro';
---

<Container size="lg">
  <!-- content -->
</Container>
```

**Props:**
- `class?: string` - Additional CSS classes
- `size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'` - Container size (default: `lg`)

**Sizes:**
- `sm` - max-w-2xl (672px)
- `md` - max-w-4xl (896px)
- `lg` - max-w-6xl (1152px)
- `xl` - max-w-7xl (1280px)
- `full` - max-w-full (100%)

### SectionContainer
Combines Section + Container for convenience.

```astro
---
import SectionContainer from '@/components/SectionContainer.astro';
---

<SectionContainer containerSize="md" sectionClass="bg-muted">
  <!-- content -->
</SectionContainer>
```

**Props:**
- `class?: string` - Classes for inner wrapper
- `sectionClass?: string` - Classes for section element
- `containerClass?: string` - Classes for container element
- `containerSize?: 'sm' | 'md' | 'lg' | 'xl' | 'full'` - Container size
- `id?: string` - Section ID

## Molecules

### ComponentShowcase
Reusable showcase section for component documentation.

```astro
---
import ComponentShowcase from '@/components/molecules/ComponentShowcase.astro';
---

<ComponentShowcase
  title="Live Example"
  description="Try the component"
  variant="highlight"
>
  <Button>Click Me</Button>
</ComponentShowcase>
```

**Props:**
- `title: string` - Section title
- `description?: string` - Optional description
- `variant?: 'default' | 'highlight'` - Visual style
- `class?: string` - Additional CSS classes

### CodeBlock
Syntax-highlighted code display.

```astro
---
import CodeBlock from '@/components/molecules/CodeBlock.astro';
---

<CodeBlock code={`<Button>Click</Button>`} language="astro" />
```

**Props:**
- `code: string` - Code to display
- `language?: string` - Language hint (default: `astro`)
- `class?: string` - Additional CSS classes

## UI Components (Atoms)

Located in `src/components/ui/`, these are shadcn components wrapped for Astro:

- Button
- Input
- Textarea
- Checkbox
- Switch
- Badge
- Calendar
- Accordion
- Breadcrumb
- Dialog
- Label
- Select
- RadioGroup

## Usage Patterns

### Simple Page Layout
```astro
<BaseLayout title="Page Title">
  <SectionContainer>
    <h1>Content</h1>
  </SectionContainer>
</BaseLayout>
```

### Multi-Section Layout
```astro
<BaseLayout title="Page Title">
  <Section class="bg-primary text-primary-foreground">
    <Container size="lg">
      <h1>Hero Section</h1>
    </Container>
  </Section>

  <SectionContainer containerSize="md">
    <h2>Main Content</h2>
  </SectionContainer>
</BaseLayout>
```

### Component Showcase Page
```astro
<BaseLayout title="Component - QP Portal">
  <SectionContainer containerSize="lg">
    <div class="mb-8">
      <h1 class="text-4xl font-bold mb-2">Component Name</h1>
      <p class="text-muted-foreground">Description</p>
    </div>

    <div class="flex flex-col gap-12">
      <ComponentShowcase
        title="Live Example"
        description="Interactive demo"
        variant="highlight"
      >
        <Component />
      </ComponentShowcase>

      <ComponentShowcase title="Usage">
        <CodeBlock code={usageCode} />
      </ComponentShowcase>
    </div>
  </SectionContainer>
</BaseLayout>
```

## File Structure

```
src/components/
├── Section.astro           # Layout: semantic section
├── Container.astro         # Layout: responsive container
├── SectionContainer.astro  # Layout: combined section + container
├── molecules/
│   ├── ComponentShowcase.astro  # Molecule: showcase section
│   └── CodeBlock.astro          # Molecule: code display
└── ui/
    ├── Button.astro        # Atom: button component
    ├── Input.astro         # Atom: input component
    └── ...                 # Other UI atoms
```
