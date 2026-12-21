<script lang="ts">
  interface Props {
    items: readonly { id: string; label: string }[];
    values: Record<string, string>;
  }

  let { items, values }: Props = $props();
</script>

<dl class="readouts">
  {#each items as item (item.id)}
    <div class="readout">
      <dt>{item.label}</dt>
      <dd>{values[item.id] ?? '–'}</dd>
    </div>
  {/each}
</dl>
