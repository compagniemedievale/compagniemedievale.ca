// Lancement commun des outils en ligne de commande : le code de sortie de
// main() devient celui de la commande, et une panne inattendue (dépôt
// abîmé, droits) se voit — le workflow échoue, mais le site publié reste
// la dernière bonne version de ce que l'outil rafraîchit.

/** Exécute l'outil et règle le code de sortie du processus. */
export function runMain(main: () => Promise<number>): void {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      process.exitCode = 1;
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    });
}
