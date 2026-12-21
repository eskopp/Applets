<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';

  interface Props {
    items: readonly { label: string; primary?: boolean; onClick: () => void }[];
  }

  let { items }: Props = $props();
</script>

<div class="button-row">
  {#each items as item (item.label)}
    <Button variant={item.primary ? 'default' : 'outline'} size="lg" onclick={item.onClick}>
      {item.label}
    </Button>
  {/each}
</div>
