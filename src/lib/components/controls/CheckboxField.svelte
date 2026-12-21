<script lang="ts">
  import { Checkbox } from '#lib/components/ui/checkbox/index.js';

  interface Props {
    label: string;
    field: { checked: boolean };
    onChange: (checked: boolean) => void;
  }

  let { label, field, onChange }: Props = $props();
</script>

<label class="checkbox">
  <Checkbox
    checked={field.checked}
    onCheckedChange={(checked) => {
      field.checked = checked;
      onChange(checked);
    }}
  />
  {label}
</label>
