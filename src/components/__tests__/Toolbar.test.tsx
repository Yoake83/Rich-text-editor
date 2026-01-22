import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toolbar } from '../Toolbar';
import { PluginRegistry, boldPlugin } from '../../editor/plugins/plugin';
import { DocumentStore } from '../../editor/core/document';
import { defaultSchema } from '../../editor/core/schema';

describe('Toolbar Component', () => {
  it('should render toolbar items', () => {
    const plugins = new PluginRegistry();
    plugins.register(boldPlugin);
    
    const store = new DocumentStore(defaultSchema, 'test');
    const state = store.getState();
    
    render(
      <Toolbar 
        plugins={plugins} 
        state={state}
        onCommand={vi.fn()}
      />
    );
    
    expect(screen.getByRole('toolbar')).toBeInTheDocument();
  });

  it('should call onCommand when button is clicked', async () => {
    const user = userEvent.setup();
    const onCommand = vi.fn();
    const plugins = new PluginRegistry();
    plugins.register(boldPlugin);
    
    const store = new DocumentStore(defaultSchema, 'test');
    const state = store.getState();
    
    render(
      <Toolbar 
        plugins={plugins} 
        state={state}
        onCommand={onCommand}
      />
    );
    
    const button = screen.getByLabelText('Bold');
    await user.click(button);
    
    expect(onCommand).toHaveBeenCalledWith('toggleBold');
  });

  it('should be keyboard navigable', async () => {
    const user = userEvent.setup();
    const plugins = new PluginRegistry();
    plugins.register(boldPlugin);
    
    const store = new DocumentStore(defaultSchema, 'test');
    const state = store.getState();
    
    render(
      <Toolbar 
        plugins={plugins} 
        state={state}
        onCommand={vi.fn()}
      />
    );
    
    await user.tab();
    expect(screen.getByLabelText('Bold')).toHaveFocus();
  });
});