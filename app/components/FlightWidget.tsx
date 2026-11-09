"use client";

import { useEffect, useRef, useState } from "react";

export default function FlightWidget() {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [hasResults, setHasResults] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const iframe = document.createElement("iframe");
    iframe.style.width = "100%";
    // Set the initial height directly on the iframe
    iframe.style.height = "420px"; 
    iframe.style.transition = "height 0.4s ease";
    iframe.style.border = "none";
    iframe.style.borderRadius = "1.5rem";
    iframe.style.backgroundColor = "#ffffff";

    container.appendChild(iframe);
    iframeRef.current = iframe; // Save the reference

    const iframeDoc = iframe.contentWindow?.document;
    if (iframeDoc) {
      iframeDoc.open();
      iframeDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { margin: 0; padding: 0; font-family: sans-serif; background: #ffffff; }
            </style>
          </head>
          <body>
            <div id="tpwl-search"></div>
            <div id="tpwl-tickets"></div>
            
            <script>
              (function () {
                var script = document.createElement("script");
                script.async = 1;
                script.type = "module";
                script.src = "https://tpemd.com/wl_web/main.js?wl_id=24280";
                document.head.appendChild(script);
                
                document.addEventListener('click', function(e) {
                  if (e.target && (e.target.innerText === 'Search flights' || e.target.innerText === 'Search')) {
                    window.parent.postMessage('flight-search-clicked', '*');
                  }
                });
              })();
            </script>
          </body>
        </html>
      `);
      iframeDoc.close();
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.data === "flight-search-clicked") {
        setHasResults(true);
        
        // FORCE the iframe to grow
        if (iframeRef.current) {
          iframeRef.current.style.height = "1100px";
        }

        // Scroll down smoothly
        setTimeout(() => {
          window.scrollTo({ top: 200, behavior: "smooth" });
        }, 100);
      }
    };
    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
      if (container.contains(iframe)) {
        container.removeChild(iframe);
      }
    };
  }, []);

  return (
    <div 
      className={`bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 sm:p-4 w-full transition-all duration-500 ease-in-out ${
        hasResults ? "min-h-[1100px]" : "min-h-[420px]"
      }`}
    >
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
