import React, { useEffect, useState } from "react";
import "./App.css";

/*
  ✅ FINAL VERSION — With Postal Fallback
  Features:
  - Fetch IP + location (via ipapi)
  - Fallback to geocode.xyz for missing postal
  - Show live time by timezone
  - Map display
  - Fetch post offices (api.postalpincode.in)
  - Search/filter feature
*/

export default function App() {
  const [ip, setIp] = useState("");
  const [loadingIp, setLoadingIp] = useState(true);
  const [info, setInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [error, setError] = useState("");
  const [postOffices, setPostOffices] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeString, setTimeString] = useState("");
  const [mapVisible, setMapVisible] = useState(false);

  // ✅ Fetch IP and location
  useEffect(() => {
    async function fetchIpAndInfo() {
      try {
        setLoadingIp(true);
        const res = await fetch(
          "https://api.allorigins.win/raw?url=https://ipapi.co/json/"
        );
        if (!res.ok) throw new Error("Failed to fetch user info");

        const data = await res.json();
        console.log("Full location data from ipapi:", data);

        const lat = parseFloat(data.latitude);
        const lon = parseFloat(data.longitude);

        const normalized = {
          ip: data.ip,
          city: data.city,
          region: data.region,
          country: data.country_name,
          latitude: isNaN(lat) ? null : lat,
          longitude: isNaN(lon) ? null : lon,
          timezone: data.timezone,
          postal: data.postal,
          org: data.org,
        };

        setIp(normalized.ip);
        setInfo(normalized);
        if (normalized.latitude && normalized.longitude) setMapVisible(true);

        // ✅ Fetch post office with fallback
        if (normalized.postal) {
          fetchPostOffices(normalized.postal);
        } else if (normalized.latitude && normalized.longitude) {
          // Fallback to geocode.xyz if postal missing
          try {
            const altRes = await fetch(
              `https://geocode.xyz/${normalized.latitude},${normalized.longitude}?geoit=json`
            );
            const altData = await altRes.json();
            console.log("Fallback postal data:", altData);
            if (altData.postal) {
              fetchPostOffices(altData.postal);
              setInfo((prev) => ({ ...prev, postal: altData.postal }));
            } else {
              console.warn("No postal found from fallback API");
              setPostOffices([]);
            }
          } catch (geoErr) {
            console.error("Fallback postal fetch failed:", geoErr);
            setPostOffices([]);
          }
        } else {
          setPostOffices([]);
        }
      } catch (err) {
        console.error(err);
        setError("Could not fetch your IP or location.");
      } finally {
        setLoadingIp(false);
      }
    }

    fetchIpAndInfo();
  }, []);

  // ✅ Auto-update live time
  useEffect(() => {
    if (!info?.timezone) return;

    const tick = () => {
      try {
        const now = new Date();
        const str = now.toLocaleString("en-GB", {
          timeZone: info.timezone,
          hour12: true,
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
        setTimeString(str);
      } catch {
        setTimeString("Time not available");
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [info]);

  // ✅ Manual refresh
  const handleGetData = async () => {
    setError("");
    setInfo(null);
    setPostOffices([]);
    setMapVisible(false);

    try {
      setLoadingInfo(true);
      const res = await fetch(
        "https://api.allorigins.win/raw?url=https://ipapi.co/json/"
      );
      if (!res.ok) throw new Error("Failed to fetch user info");

      const data = await res.json();
      console.log("Refreshed location data:", data);

      const lat = parseFloat(data.latitude);
      const lon = parseFloat(data.longitude);

      const normalized = {
        ip: data.ip,
        city: data.city,
        region: data.region,
        country: data.country_name,
        latitude: isNaN(lat) ? null : lat,
        longitude: isNaN(lon) ? null : lon,
        timezone: data.timezone,
        postal: data.postal,
        org: data.org,
      };

      setIp(normalized.ip);
      setInfo(normalized);
      if (normalized.latitude && normalized.longitude) setMapVisible(true);

      if (normalized.postal) {
        fetchPostOffices(normalized.postal);
      } else if (normalized.latitude && normalized.longitude) {
        const altRes = await fetch(
          `https://geocode.xyz/${normalized.latitude},${normalized.longitude}?geoit=json`
        );
        const altData = await altRes.json();
        console.log("Fallback postal (refresh):", altData);
        if (altData.postal) {
          fetchPostOffices(altData.postal);
          setInfo((prev) => ({ ...prev, postal: altData.postal }));
        }
      }
    } catch (err) {
      console.error(err);
      setError("Failed to refresh data.");
    } finally {
      setLoadingInfo(false);
    }
  };

  // ✅ Fetch post offices
  const fetchPostOffices = async (pincode) => {
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      if (!res.ok) throw new Error("Postal API failed");

      const arr = await res.json();
      if (!Array.isArray(arr) || arr.length === 0) return setPostOffices([]);

      const result = arr[0];
      if (result.Status !== "Success" || !Array.isArray(result.PostOffice))
        return setPostOffices([]);

      setPostOffices(result.PostOffice);
    } catch (err) {
      console.error("Error fetching post offices:", err);
      setPostOffices([]);
      setError("Failed to fetch post offices.");
    }
  };

  // ✅ Filter
  const filteredPostOffices = postOffices.filter((po) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return (
      (po.Name || "").toLowerCase().includes(term) ||
      (po.BranchType || "").toLowerCase().includes(term)
    );
  });

  // ✅ UI
  return (
    <div className="page">
      <div className="left-card">
        <div className="illustration">
          <div className="circle-illu" />
        </div>
        <div className="left-content">
          <h1>Post Office Application</h1>
          <p className="muted">
            This app detects your IP, shows your location on a map,
            displays your local time, and lists nearby post offices.
          </p>

          <div className="ip-row">
            <div className="label">Your Current IP Address is:</div>
            <div className="ip-box">
              {loadingIp ? "Loading..." : ip || "Not available"}
            </div>
          </div>

          <button
            className="primary-btn"
            onClick={handleGetData}
            disabled={loadingInfo}
          >
            {loadingInfo ? "Fetching..." : "Get Data"}
          </button>
        </div>
      </div>

      <div className="right-panel">
        <div className="summary">
          <div className="summary-row">
            <div>
              <b>IP Address:</b> {info?.ip ?? (loadingInfo ? "Loading..." : "-")}
            </div>
            <div>
              <b>Org:</b> {info?.org ?? "-"}
            </div>
          </div>
          <div className="summary-row">
            <div>
              <b>City:</b> {info?.city ?? "-"}
            </div>
            <div>
              <b>Region:</b> {info?.region ?? "-"}
            </div>
            <div>
              <b>Country:</b> {info?.country ?? "-"}
            </div>
          </div>
        </div>

        <div className="map-card">
          <h3>Your Current Location</h3>
          {mapVisible && info?.latitude && info?.longitude ? (
            <iframe
              title="user-map"
              className="map-iframe"
              src={`https://maps.google.com/maps?q=${info.latitude},${info.longitude}&z=14&output=embed`}
              loading="lazy"
            />
          ) : (
            <div className="map-empty">
              Map will appear here after you click "Get Data" (if coordinates are available)
            </div>
          )}
        </div>

        <div className="info-card">
          <h4>More Information About You</h4>
          <div className="info-row">
            <b>Time Zone:</b> {info?.timezone ?? "-"}
          </div>
          <div className="info-row">
            <b>Current Time:</b> {timeString || "-"}
          </div>
          <div className="info-row">
            <b>Pincode:</b> {info?.postal ?? "-"}
          </div>
          <div className="info-row">
            <b>Message:</b>{" "}
            {postOffices.length
              ? `${postOffices.length} post office(s) found`
              : "-"}
          </div>
        </div>

        <div className="post-card">
          <h4>Post Offices Near You</h4>

          <input
            className="search-input"
            placeholder="Search by name or branch type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          {error && <div className="error-text">{error}</div>}

          {!loadingInfo && postOffices.length === 0 && (
            <div className="muted">No post office data to show</div>
          )}

          <div className="post-grid">
            {filteredPostOffices.map((po, idx) => (
              <div className="post-item" key={idx}>
                <div className="po-name">{po.Name}</div>
                <div className="po-small">
                  <b>Branch Type:</b> {po.BranchType}
                </div>
                <div className="po-small">
                  <b>Delivery:</b> {po.DeliveryStatus}
                </div>
                <div className="po-small">
                  <b>District:</b> {po.District}
                </div>
                <div className="po-small">
                  <b>Division:</b> {po.Division}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
