package auth

import (
	"sync"
	"time"
)

// LoginLimiter tracks failed login attempts within a sliding time window to
// defend against brute-force and credential-stuffing attacks.
type LoginLimiter struct {
	mu       sync.Mutex
	maxFails int
	window   time.Duration
	entries  map[string][]time.Time
	nowFunc  func() time.Time
}

func NewLoginLimiter(maxFails int, window time.Duration) *LoginLimiter {
	return &LoginLimiter{
		maxFails: maxFails,
		window:   window,
		entries:  make(map[string][]time.Time),
		nowFunc:  time.Now,
	}
}

func (l *LoginLimiter) pruneLocked(key string, now time.Time) []time.Time {
	cutoff := now.Add(-l.window)
	list := l.entries[key]
	kept := list[:0]
	for _, ts := range list {
		if ts.After(cutoff) {
			kept = append(kept, ts)
		}
	}
	if len(kept) == 0 {
		delete(l.entries, key)
		return nil
	}
	l.entries[key] = kept
	return kept
}

// Allow reports whether the key may attempt login now. If blocked, retryAfter
// indicates how long until the oldest failure leaves the window.
func (l *LoginLimiter) Allow(key string) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := l.nowFunc()
	kept := l.pruneLocked(key, now)
	if len(kept) < l.maxFails {
		return true, 0
	}
	retry := kept[0].Add(l.window).Sub(now)
	if retry < time.Second {
		retry = time.Second
	}
	return false, retry
}

func (l *LoginLimiter) RecordFailure(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := l.nowFunc()
	kept := l.pruneLocked(key, now)
	l.entries[key] = append(kept, now)

	// Guard against unbounded memory growth under distributed scans.
	if len(l.entries) > 10000 {
		cutoff := now.Add(-l.window)
		for k, times := range l.entries {
			if len(times) == 0 || !times[len(times)-1].After(cutoff) {
				delete(l.entries, k)
			}
		}
	}
}

func (l *LoginLimiter) Reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.entries, key)
}
