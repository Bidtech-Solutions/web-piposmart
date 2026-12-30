package handlers

import (
	"bytes"
	"net/url"
	"strings"

	"golang.org/x/net/html"
	"golang.org/x/net/html/atom"
)

var allowedArticleTags = map[string]bool{
	"p": true, "br": true, "hr": true,
	"h2": true, "h3": true, "h4": true,
	"strong": true, "b": true, "em": true, "i": true, "u": true, "s": true,
	"ul": true, "ol": true, "li": true,
	"blockquote": true, "code": true, "pre": true,
	"a": true, "img": true, "span": true, "figure": true, "figcaption": true,
}

var droppedSubtreeTags = map[string]bool{
	"script": true, "style": true, "iframe": true, "object": true,
	"embed": true, "form": true, "svg": true, "math": true, "noscript": true,
}

func isSafeURL(raw string, allowMailto bool) bool {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return false
	}
	// Reject protocol-relative URLs like //evil.com
	if strings.HasPrefix(trimmed, "//") {
		return false
	}
	if strings.HasPrefix(trimmed, "/") {
		return true
	}
	parsed, err := url.Parse(trimmed)
	if err != nil {
		return false
	}
	scheme := strings.ToLower(parsed.Scheme)
	if scheme == "http" || scheme == "https" {
		return parsed.Host != ""
	}
	if allowMailto && scheme == "mailto" {
		return true
	}
	return false
}

func sanitizeNode(n *html.Node) *html.Node {
	switch n.Type {
	case html.TextNode:
		return &html.Node{Type: html.TextNode, Data: n.Data}
	case html.ElementNode:
		tag := strings.ToLower(n.Data)
		if droppedSubtreeTags[tag] {
			return nil
		}
		if !allowedArticleTags[tag] {
			// Unwrap disallowed container tags while keeping safe inner text/nodes.
			frag := &html.Node{Type: html.DocumentNode}
			for c := n.FirstChild; c != nil; c = c.NextSibling {
				if clean := sanitizeNode(c); clean != nil {
					appendClean(frag, clean)
				}
			}
			return frag
		}

		clean := &html.Node{
			Type:     html.ElementNode,
			Data:     tag,
			DataAtom: atom.Lookup([]byte(tag)),
		}
		var hasTargetBlank bool
		for _, attr := range n.Attr {
			key := strings.ToLower(attr.Key)
			val := strings.TrimSpace(attr.Val)
			switch tag {
			case "a":
				if key == "href" && isSafeURL(val, true) {
					clean.Attr = append(clean.Attr, html.Attribute{Key: "href", Val: val})
				} else if key == "target" && val == "_blank" {
					hasTargetBlank = true
					clean.Attr = append(clean.Attr, html.Attribute{Key: "target", Val: "_blank"})
				}
			case "img":
				if key == "src" && isSafeURL(val, false) {
					clean.Attr = append(clean.Attr, html.Attribute{Key: "src", Val: val})
				} else if key == "alt" || key == "title" {
					clean.Attr = append(clean.Attr, html.Attribute{Key: key, Val: val})
				}
			}
		}
		if tag == "a" && hasTargetBlank {
			clean.Attr = append(clean.Attr, html.Attribute{Key: "rel", Val: "noopener noreferrer"})
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			if child := sanitizeNode(c); child != nil {
				appendClean(clean, child)
			}
		}
		return clean
	default:
		return nil
	}
}

func appendClean(parent, node *html.Node) {
	if node.Type == html.DocumentNode {
		for c := node.FirstChild; c != nil; {
			next := c.NextSibling
			node.RemoveChild(c)
			parent.AppendChild(c)
			c = next
		}
		return
	}
	parent.AppendChild(node)
}

// sanitizeArticleHTML parses HTML fragments and returns only whitelisted tags
// and safe URLs to protect public article pages from Stored XSS.
func sanitizeArticleHTML(raw string) string {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return ""
	}
	contextNode := &html.Node{Type: html.ElementNode, Data: "div", DataAtom: atom.Div}
	nodes, err := html.ParseFragment(strings.NewReader(trimmed), contextNode)
	if err != nil {
		return html.EscapeString(trimmed)
	}
	root := &html.Node{Type: html.DocumentNode}
	for _, n := range nodes {
		if clean := sanitizeNode(n); clean != nil {
			appendClean(root, clean)
		}
	}
	var buf bytes.Buffer
	for c := root.FirstChild; c != nil; c = c.NextSibling {
		_ = html.Render(&buf, c)
	}
	return buf.String()
}
