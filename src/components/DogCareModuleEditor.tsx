import { Button, Checkbox, Input, Space } from 'antd';

export interface DogCareModule {
  module_name: string;
  module_type: 'default' | 'custom';
  checked: boolean;
}

interface Props {
  value?: DogCareModule[];
  onChange?: (modules: DogCareModule[]) => void;
  disabled?: boolean;
}

const DEFAULT_MODULES: DogCareModule[] = ['早饭', '午饭', '下午茶', '晚饭'].map((name) => ({
  module_name: name,
  module_type: 'default' as const,
  checked: false,
}));

export function DogCareModuleEditor({ value, onChange, disabled = false }: Props) {
  const modules = value && value.length ? value : DEFAULT_MODULES;

  const setModules = (next: DogCareModule[]) => onChange?.(next);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      {modules.map((m, idx) => (
        <Checkbox
          key={`${m.module_name}-${idx}`}
          checked={m.checked}
          disabled={disabled}
          onChange={(e) => {
            const next = [...modules];
            next[idx] = { ...m, checked: e.target.checked };
            setModules(next);
          }}
        >
          {m.module_name}
        </Checkbox>
      ))}
      <Input.Search
        placeholder="新增自定义模块（如：吃药）"
        enterButton="添加"
        disabled={disabled}
        onSearch={(v) => {
          const name = v.trim();
          if (!name) return;
          if (modules.some((m) => m.module_name === name)) return;
          setModules([...modules, { module_name: name, module_type: 'custom', checked: false }]);
        }}
      />
      <Button
        danger
        disabled={disabled}
        onClick={() => setModules(modules.filter((m) => m.module_type === 'default'))}
        size="small"
      >
        清空自定义模块
      </Button>
    </Space>
  );
}

