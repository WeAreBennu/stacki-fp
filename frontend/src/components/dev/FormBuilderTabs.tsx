// Form Builder Tabs
// Switch between builder and preview

interface FormBuilderTabsProps {
  activeTab: 'builder' | 'preview';
  onTabChange: (tab: 'builder' | 'preview') => void;
}

export function FormBuilderTabs({ activeTab, onTabChange }: FormBuilderTabsProps) {
  return (
    <div className="border-b">
      <div className="flex gap-4">
        <button
          onClick={() => onTabChange('builder')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'builder'
              ? 'border-b-2 border-blue-500 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Builder
        </button>
        <button
          onClick={() => onTabChange('preview')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'preview'
              ? 'border-b-2 border-blue-500 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Preview
        </button>
      </div>
    </div>
  );
}
