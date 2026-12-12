// WebView needs a native document picker for Blob downloads.
download = async function(blob, name) {
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (!PenroomFiles.begin()) {
      $('saved').textContent = 'Finish the current export first';
      return;
    }
    for (let offset = 0; offset < bytes.length; offset += 16384) {
      const chunk = bytes.subarray(offset, offset + 16384);
      if (!PenroomFiles.append(btoa(String.fromCharCode(...chunk)))) throw Error();
    }
    PenroomFiles.finish(name);
  } catch {
    $('saved').textContent = 'Export failed. Check device storage.';
  }
};
$('print').textContent = 'Save PDF';
$('print').onclick = () => $('pdf').click();
