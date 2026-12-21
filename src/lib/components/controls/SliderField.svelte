<script lang="ts">
  import { Input } from '#lib/components/ui/input/index.js';
  import { Slider } from '#lib/components/ui/slider/index.js';

  interface Props {
    id: string;
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    field: { value: number; text: string };
    onChange: (value: number) => void;
  }

  let { id, label, unit, min, max, step, field, onChange }: Props = $props();

  const clamp = (value: number) => Math.min(max, Math.max(min, value));

  function slide(value: number) {
    // The slider reports its own snapping of off-step values, which is not a user change.
    if (Math.abs(value - field.value) <= step / 2) return;
    field.value = value;
    field.text = String(value);
    onChange(value);
  }

  function type(event: Event) {
    const text = (event.currentTarget as HTMLInputElement).value;
    if (text === '' || Number.isNaN(Number(text))) return;
    field.text = text;
    field.value = clamp(Number(text));
    onChange(field.value);
  }

  function commit(event: Event) {
    field.value = clamp(Number((event.currentTarget as HTMLInputElement).value));
    field.text = String(field.value);
    onChange(field.value);
  }
</script>

<div class="field" data-field={id}>
  <div class="field-head">
    <label for="field-{id}-number">{label}</label>
    <span class="unit">{unit}</span>
  </div>
  <div class="field-row">
    <Slider
      type="single"
      {min}
      {max}
      {step}
      value={field.value}
      onValueChange={slide}
      thumbLabel={label}
    />
    <Input
      id="field-{id}-number"
      type="number"
      {min}
      {max}
      {step}
      value={field.text}
      oninput={type}
      onchange={commit}
      aria-label="{label} in {unit}, genauer Wert"
    />
  </div>
</div>
