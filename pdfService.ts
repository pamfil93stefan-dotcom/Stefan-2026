
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ProcesVerbal } from '../types';

// Utility to clean Romanian diacritics for standard PDF fonts
const cleanDiacritics = (text: string = ''): string => {
  const map: { [key: string]: string } = {
    'ă': 'a', 'Ă': 'A',
    'â': 'a', 'Â': 'A',
    'î': 'i', 'Î': 'I',
    'ș': 's', 'Ș': 'S',
    'ț': 't', 'Ț': 'T'
  };
  return text.replace(/[ăĂâÂîÎșȘțȚ]/g, (m) => map[m] || m);
};

export const exportToPDF = async (pv: ProcesVerbal) => {
  try {
    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4',
      compress: true
    });
    
    const margin = 20;
    let currentY = 20;

    // Header
    doc.setFontSize(18);
    doc.setTextColor(40);
    doc.text(cleanDiacritics('PROCES-VERBAL DE PREDARE-PRIMIRE'), 105, currentY, { align: 'center' });
    currentY += 10;
    
    doc.setFontSize(12);
    doc.text(`Nr. ${pv.number} din data ${new Date(pv.date).toLocaleDateString('ro-RO')}`, 105, currentY, { align: 'center' });
    currentY += 15;

    // Background Watermark logic in PDF (simplified)
    doc.saveGraphicsState();
    doc.setGState(new (doc as any).GState({ opacity: 0.05 }));
    doc.setFontSize(60);
    doc.setTextColor(251, 191, 36);
    doc.text('HIGHLIGHT', 105, 150, { align: 'center', angle: 45 });
    doc.restoreGraphicsState();

    const drawParty = (party: any, label: string, y: number) => {
      // Background Highlight Color
      doc.setFillColor(251, 191, 36);
      doc.rect(margin, y - 5, 40, 7, 'F');
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text(`${label}:`, margin, y);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      let textY = y;
      doc.text(cleanDiacritics(party.name || '(Nespecificat)'), margin + 45, textY);
      textY += 6;
      doc.setFontSize(10);
      doc.setTextColor(80);
      doc.text(`CIF/CNP: ${cleanDiacritics(party.identity || '-')} | Reg. Com: ${cleanDiacritics(party.regCom || 'N/A')}`, margin + 45, textY);
      
      if (party.representative) {
        textY += 6;
        doc.setFont("helvetica", "italic");
        doc.text(`Reprezentat prin: ${cleanDiacritics(party.representative)}`, margin + 45, textY);
      }
      return textY + 12;
    };

    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(cleanDiacritics('Intre partile:'), margin, currentY);
    currentY += 10;

    currentY = drawParty(pv.sender, 'PREDATOR', currentY);
    currentY = drawParty(pv.receiver, 'PRIMITOR', currentY);

    currentY += 5;
    doc.setTextColor(0);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(cleanDiacritics('Obiectul prezentului proces-verbal il constituie predarea-primirea urmatoarelor bunuri:'), margin, currentY);
    currentY += 5;

    // Items Table
    const tableRows = pv.items.map((item, index) => [
      index + 1,
      cleanDiacritics(item.description || 'Nespecificat'),
      `${item.quantity} ${cleanDiacritics(item.unit)}`,
      cleanDiacritics(item.condition),
      cleanDiacritics(item.observations)
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Nr.', 'Denumire Bun', 'Cantitate', 'Stare', 'Observatii']],
      body: tableRows,
      theme: 'striped',
      headStyles: { fillColor: [40, 40, 40] },
      margin: { left: margin, right: margin },
      didDrawPage: (data) => {
        currentY = data.cursor?.y || currentY;
      }
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;

    // Add Images if they exist
    if (pv.images && pv.images.length > 0) {
      if (currentY > 200) { doc.addPage(); currentY = 20; }
      doc.setFont("helvetica", "bold");
      doc.text(cleanDiacritics('ANEXA FOTO:'), margin, currentY);
      currentY += 10;
      
      let xPos = margin;
      const imgSize = 50;
      const spacing = 5;
      
      for (const img of pv.images) {
        if (xPos + imgSize > 190) {
          xPos = margin;
          currentY += imgSize + spacing;
          if (currentY > 240) { doc.addPage(); currentY = 20; }
        }
        try {
          doc.addImage(img, 'JPEG', xPos, currentY, imgSize, imgSize, undefined, 'FAST');
          xPos += imgSize + spacing;
        } catch (e) { 
          console.error("Image processing error", e); 
        }
      }
      currentY += imgSize + 10;
    }

    if (currentY > 240) { doc.addPage(); currentY = 20; }

    // Signatures
    doc.setFont("helvetica", "bold");
    doc.text('Am predat,', margin, currentY);
    doc.text('Am primit,', 140, currentY);
    
    currentY += 5;
    if (pv.signatures.sender) {
      doc.addImage(pv.signatures.sender, 'PNG', margin, currentY, 40, 20, undefined, 'FAST');
    } else {
      doc.line(margin, currentY + 15, margin + 50, currentY + 15);
    }

    if (pv.signatures.receiver) {
      doc.addImage(pv.signatures.receiver, 'PNG', 140, currentY, 40, 20, undefined, 'FAST');
    } else {
      doc.line(140, currentY + 15, 140 + 50, currentY + 15);
    }

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(cleanDiacritics('Document semnat electronic conform Legii 455/2001.'), 105, 280, { align: 'center' });
    doc.text(`Generat prin E-ProcesVerbal Pro la data de ${new Date().toLocaleString('ro-RO')}`, 105, 285, { align: 'center' });

    doc.save(`PV_${pv.number.replace(/\//g, '-')}.pdf`);
  } catch (error) {
    console.error("PDF Export failed:", error);
    alert("Eroare la exportul PDF.");
  }
};
