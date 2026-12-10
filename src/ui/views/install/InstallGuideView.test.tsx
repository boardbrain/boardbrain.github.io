import { RecordingDelivery } from '@tests/support/deliveryFakes';
import { aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InstallGuideView } from './InstallGuideView';

const ADDRESS = 'https://boardbrain.github.io/';

describe('US-IS-01 guide instead of the app on iPhone and iPad (design I4-G)', () => {
  it('AK-1: Safari shows the three steps to the home screen and nothing else', async () => {
    renderWithApp(<InstallGuideView gate="safari" address={ADDRESS} />);

    expect(
      await screen.findByRole('heading', { name: 'BoardBrain installieren' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('„Teilen“ antippen')).toBeInTheDocument();
    expect(screen.getByText('„Zum Home-Bildschirm“ wählen')).toBeInTheDocument();
    expect(screen.queryByText(ADDRESS)).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('AK-2: another browser shows the address to open in Safari', async () => {
    renderWithApp(<InstallGuideView gate="other-browser" address={ADDRESS} />);

    expect(await screen.findByRole('heading', { name: 'In Safari öffnen' })).toBeInTheDocument();
    expect(screen.getByText(ADDRESS)).toBeInTheDocument();
  });

  it('AK-4: without data there is no backup to save', async () => {
    const { db } = renderWithApp(<InstallGuideView gate="safari" address={ADDRESS} />);
    await db.persons.count();

    expect(await screen.findByText('„Teilen“ antippen')).toBeInTheDocument();
    expect(screen.queryByText('Schon Daten hier?')).not.toBeInTheDocument();
  });

  it('AK-4: with data a full backup can be saved for the installed app', async () => {
    const delivery = new RecordingDelivery();
    const { db } = renderWithApp(<InstallGuideView gate="other-browser" address={ADDRESS} />, {
      delivery,
    });
    await db.persons.add(aPerson());

    expect(await screen.findByText('Schon Daten hier?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Backup speichern' }));

    await waitFor(() => {
      expect(delivery.delivered).toHaveLength(1);
    });
    expect(delivery.delivered[0]?.document.name).toMatch(/_backup\.json/);
  });
});
