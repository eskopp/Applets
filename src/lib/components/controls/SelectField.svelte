<script lang="ts">
  import { NativeSelect, NativeSelectOption } from '#lib/components/ui/native-select/index.js';

  interface Props {
    id: string;
    label: string;
    field: { value: string; options: readonly { value: string; label: string }[] };
    onChange: (value: string) => void;
  }

  let { id, label, field, onChange }: Props = $props();
</script>

<div class="field">
  <div class="field-head">
    <label for="select-{id}">{label}</label>
  </div>
  <NativeSelect
    id="select-{id}"
    class="w-full"
    value={field.value}
    onchange={(event) => {
      field.value = (event.currentTarget as HTMLSelectElement).value;
      onChange(field.value);
    }}
  >
    {#each field.options as option (option.value)}
      <NativeSelectOption value={option.value}>{option.label}</NativeSelectOption>
    {/each}
  </NativeSelect>
</div>
