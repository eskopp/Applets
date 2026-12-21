<script lang="ts">
  import { Input } from '#lib/components/ui/input/index.js';

  interface Props {
    id: string;
    label: string;
    placeholder?: string | undefined;
    field: { value: string; error: string | null };
    onChange: (value: string) => void;
  }

  let { id, label, placeholder, field, onChange }: Props = $props();
</script>

<div class="field">
  <div class="field-head">
    <label for="text-{id}">{label}</label>
  </div>
  <Input
    id="text-{id}"
    type="text"
    autocomplete="off"
    spellcheck="false"
    {placeholder}
    value={field.value}
    aria-invalid={field.error !== null}
    oninput={(event) => {
      field.value = (event.currentTarget as HTMLInputElement).value;
      onChange(field.value);
    }}
  />
  <p class="hint" role="alert" hidden={field.error === null}>{field.error ?? ''}</p>
</div>
