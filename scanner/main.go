package main

import (
	"bufio"
	"crypto/tls"
	"encoding/csv"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"
)

const timeout = 10 * time.Second

const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0"

type result struct {
	site, status, detail string
}

func dial(host string, minVersion uint16, curves []tls.CurveID) error {
	d := &net.Dialer{Timeout: timeout}
	cfg := &tls.Config{ServerName: host, MinVersion: minVersion}
	if curves != nil {
		cfg.CurvePreferences = curves
	}
	conn, err := tls.DialWithDialer(d, "tcp", net.JoinHostPort(host, "443"), cfg)
	if err != nil {
		return err
	}
	conn.Close()
	return nil
}

func isTimeout(err error) bool {
	var ne net.Error
	return errors.As(err, &ne) && ne.Timeout()
}

func checkOne(host string) result {
	if err := dial(host, tls.VersionTLS12, nil); err != nil {
		return result{host, "error", err.Error()}
	}
	err := dial(host, tls.VersionTLS13, []tls.CurveID{tls.X25519MLKEM768})
	if err == nil {
		return result{host, "safe", "X25519MLKEM768 accepted"}
	}
	if isTimeout(err) {
		return result{host, "error", "timeout on quantum-safe check"}
	}
	return result{host, "old-lock", "quantum-safe lock refused"}
}

func landingHost(host string) string {
	client := &http.Client{Timeout: timeout}
	tries := []string{host}
	if !strings.HasPrefix(host, "www.") {
		tries = append(tries, "www."+host)
	}
	for _, h := range tries {
		req, err := http.NewRequest("GET", "https://"+h, nil)
		if err != nil {
			continue
		}
		req.Header.Set("User-Agent", userAgent)
		resp, err := client.Do(req)
		if err != nil {
			continue
		}
		resp.Body.Close()
		return resp.Request.URL.Hostname()
	}
	return host
}

func check(host string) result {
	final := landingHost(host)
	if strings.Contains(final, "perfdrive.com") {
		return result{host, "error", "blocked the scan with a bot check (landed on " + final + ")"}
	}
	r := checkOne(final)
	if r.status == "error" && !strings.HasPrefix(final, "www.") {
		r2 := checkOne("www." + final)
		if r2.status != "error" {
			r = r2
			final = "www." + final
		}
	}
	r.site = host
	if final != host {
		r.detail += " (landed on " + final + ")"
	}
	return r
}

func readSites(path string) ([]string, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	var sites []string
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		s := strings.TrimSpace(sc.Text())
		s = strings.TrimPrefix(s, "https://")
		s = strings.TrimPrefix(s, "http://")
		s = strings.TrimSuffix(s, "/")
		if s == "" || strings.HasPrefix(s, "#") {
			continue
		}
		sites = append(sites, s)
	}
	return sites, sc.Err()
}

func main() {
	in, out := "sites.txt", "results.csv"
	if len(os.Args) > 1 {
		in = os.Args[1]
	}
	if len(os.Args) > 2 {
		out = os.Args[2]
	}

	sites, err := readSites(in)
	if err != nil {
		fmt.Println("cannot read", in+":", err)
		os.Exit(1)
	}

	results := make([]result, len(sites))
	var wg sync.WaitGroup
	sem := make(chan struct{}, 10)
	for i, s := range sites {
		wg.Add(1)
		sem <- struct{}{}
		go func(i int, s string) {
			defer wg.Done()
			defer func() { <-sem }()
			results[i] = check(s)
		}(i, s)
	}
	wg.Wait()

	f, err := os.Create(out)
	if err != nil {
		fmt.Println("cannot write", out+":", err)
		os.Exit(1)
	}
	defer f.Close()
	w := csv.NewWriter(f)
	w.Write([]string{"site", "status", "detail"})
	counts := map[string]int{}
	for _, r := range results {
		w.Write([]string{r.site, r.status, r.detail})
		counts[r.status]++
	}
	w.Flush()

	fmt.Printf("done: %d sites | safe %d | old-lock %d | error %d\n",
		len(results), counts["safe"], counts["old-lock"], counts["error"])
	fmt.Println("saved to", out)
}
