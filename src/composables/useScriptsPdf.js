import { jsPDF } from "jspdf";
import { useEventStore } from "@/stores/eventStore";

// ── Colours ───────────────────────────────────────────────────────────────────
const BLUE       = [0, 127, 188];
const YELLOW     = [247, 227, 38];
const PURPLE     = [92, 45, 145];
const GOLD       = [184, 134, 11];
const DARK  = [30, 30, 30];
const MUTED = [120, 120, 120];

// ── Page constants ────────────────────────────────────────────────────────────
const PW     = 210;
const PH     = 297;
const MARGIN = 14;
const W      = PW - 2 * MARGIN;
const BOTTOM = PH - MARGIN - 8;

export function useScriptsPdf() {
  const eventStore = useEventStore();

  /**
   * @param {Object} opts
   * @param {Object|null} opts.specialScript    - Impact or Inspire script row
   * @param {string}      opts.specialName      - "Impact Award" | "Inspire Award"
   * @param {Object|null} opts.leadershipScript - FTC FIRST Leadership Award script (or null)
   * @param {Array}       opts.winners          - [{ awardName, team }]
   * @param {Map}         opts.scriptByAward    - Map<awardName, script>
   * @param {boolean}     opts.isFTC
   */
  const generate = ({ specialScript, specialName, inspireScripts = null, leadershipScript = null, winners, scriptByAward, isFTC }) => {
    const doc  = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const code = eventStore.selectedEvent?.value?.toUpperCase() ?? "—";
    const dateStr = new Date().toLocaleString();

    let y = 0;

    // ── Page header ───────────────────────────────────────────────────────────
    const drawPageHeader = () => {
      doc.setFillColor(...BLUE);
      doc.rect(0, 0, PW, 18, "F");
      doc.setFillColor(...YELLOW);
      doc.rect(0, 18, PW, 2.5, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text("Award Scripts", MARGIN, 12.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text(`${code}  ·  ${dateStr}`, PW - MARGIN, 12.5, { align: "right" });

      y = 26;
    };

    // ── Page number footer ────────────────────────────────────────────────────
    const drawPageNumber = () => {
      const n = doc.internal.getNumberOfPages();
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(...MUTED);
        doc.text(`${i} / ${n}`, PW - MARGIN, PH - MARGIN + 2, { align: "right" });
      }
    };

    // ── Confidential sub-header (every page after the first) ─────────────────
    const drawConfidentialBanner = () => {
      doc.setFillColor(211, 47, 47);
      doc.rect(MARGIN, y, W, 10, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text("CONFIDENCIAL — NÃO DISTRIBUIR", PW / 2, y + 6.5, { align: "center" });
      y += 14;
    };

    // ── Space guard ───────────────────────────────────────────────────────────
    const need = (mm) => {
      if (y + mm > BOTTOM) {
        doc.addPage();
        drawPageHeader();
        drawConfidentialBanner();
      }
    };

    // ── Wrap text into lines fitting maxWidth ─────────────────────────────────
    const wrapLines = (text, maxWidth, fontSize) => {
      doc.setFontSize(fontSize);
      return doc.splitTextToSize(text || "", maxWidth);
    };


    // ── Draw one award block (special: Impact / Inspire) ─────────────────────
    const drawSpecialBlock = (script, accentColor, badgeLabel) => {
      need(50);

      // Accent stripe + header bg
      doc.setFillColor(...accentColor, 0.12);
      doc.setFillColor(accentColor[0], accentColor[1], accentColor[2], 0.12);
      // Use a light tint manually
      const tint = accentColor.map(c => Math.round(c + (255 - c) * 0.88));
      doc.setFillColor(...tint);
      doc.rect(MARGIN, y, W, 14, "F");
      doc.setFillColor(...accentColor);
      doc.rect(MARGIN, y, 3, 14, "F");

      // Badge chip
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      doc.setTextColor(255, 255, 255);
      const bw = doc.getTextWidth(badgeLabel) + 4;
      doc.setFillColor(...accentColor);
      doc.roundedRect(MARGIN + 6, y + 3, bw, 5, 1, 1, "F");
      doc.text(badgeLabel, MARGIN + 8, y + 6.5);

      // Award name
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...DARK);
      doc.text(script ? `${script.teamName}  –  #${script.teamNumber}` : "Winner not declared", MARGIN + 8 + bw + 3, y + 8);

      y += 16;

      if (!script) return;

      // Script text
      if (script.scriptText) {
        const lines = wrapLines(script.scriptText, W - 4, 9);
        const blockH = lines.length * 5 + 8;
        need(blockH);
        doc.setFillColor(250, 250, 250);
        doc.setDrawColor(220, 220, 220);
        doc.roundedRect(MARGIN + 2, y, W - 4, blockH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(...DARK);
        lines.forEach((line, i) => {
          need(5);
          doc.text(line, MARGIN + 5, y + 6 + i * 5);
        });
        y += blockH + 4;
      } else {
        need(10);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        doc.text("No script submitted yet.", MARGIN + 2, y + 5);
        y += 10;
      }

      y += 4;
    };

    // ── Draw one nomination-based winner block ────────────────────────────────
    const drawWinnerBlock = (winner, script) => {
      need(44);

      // Header row
      doc.setFillColor(240, 244, 248);
      doc.rect(MARGIN, y, W, 12, "F");
      doc.setFillColor(...BLUE);
      doc.rect(MARGIN, y, 2.5, 12, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(...DARK);
      doc.text(winner.awardName, MARGIN + 6, y + 5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text(`${winner.team.teamName}  –  #${winner.team.teamNumber}`, MARGIN + 6, y + 10);

      y += 14;

      if (!script) {
        need(10);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        doc.text("No script submitted yet.", MARGIN + 2, y + 5);
        y += 10;
      } else {
        // Script text
        if (script.scriptText) {
          const lines = wrapLines(script.scriptText, W - 4, 9);
          const blockH = lines.length * 5 + 8;
          need(blockH);
          doc.setFillColor(250, 250, 250);
          doc.setDrawColor(220, 220, 220);
          doc.roundedRect(MARGIN + 2, y, W - 4, blockH, 1.5, 1.5, "FD");
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(...DARK);
          lines.forEach((line, i) => {
            need(5);
            doc.text(line, MARGIN + 5, y + 6 + i * 5);
          });
          y += blockH + 4;
        } else {
          need(10);
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8.5);
          doc.setTextColor(...MUTED);
          doc.text("No script submitted yet.", MARGIN + 2, y + 5);
          y += 10;
        }
      }

      y += 5;
    };

    // ── Build document ────────────────────────────────────────────────────────
    drawPageHeader();

    // Confidential banner
    need(14);
    doc.setFillColor(211, 47, 47);
    doc.rect(MARGIN, y, W, 10, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text("CONFIDENCIAL — NÃO DISTRIBUIR", PW / 2, y + 6.5, { align: "center" });
    y += 14;

    // Special award first (Impact / Inspire)
    const accentColor = isFTC ? PURPLE : GOLD;
    if (isFTC && inspireScripts && inspireScripts.size > 0) {
      // Multiple placements: draw each separately
      const placements = [...inspireScripts.keys()].sort();
      placements.forEach((p) => {
        const badge = placements.length > 1
          ? `INSPIRE — ${p === 1 ? '1º LUGAR' : p === 2 ? '2º LUGAR' : '3º LUGAR'}`
          : 'INSPIRE';
        drawSpecialBlock(inspireScripts.get(p), PURPLE, badge);
      });
    } else {
      const badgeLabel = isFTC ? "INSPIRE" : "IMPACT";
      drawSpecialBlock(specialScript, accentColor, badgeLabel);
    }

    // FTC: FIRST Leadership Award (second special block)
    if (isFTC && leadershipScript) {
      drawSpecialBlock(leadershipScript, [21, 101, 192], "FIRST LEADERSHIP");
    }

    // Divider between special and nomination-based winners
    if (winners.length > 0) {
      need(8);
      doc.setDrawColor(220, 220, 220);
      doc.line(MARGIN, y, PW - MARGIN, y);
      y += 6;
    }

    // Nomination-based winners
    for (const winner of winners) {
      drawWinnerBlock(winner, scriptByAward.get(winner.awardName) ?? null);
    }

    drawPageNumber();

    const dateTag = new Date().toISOString().slice(0, 10);
    doc.save(`scripts-${code.toLowerCase()}-${dateTag}.pdf`);
  };

  return { generate };
}
