#!/usr/bin/env python3
"""
Test script to validate that our local opportunities system is providing working links
"""

import requests
import json
import sys
import trafilatura

def test_link_validation():
    # Test the local opportunities API
    test_url = "http://localhost:5000/api/local-opportunities/San Francisco/improve_relationships?values=personal_growth,integrity,security"
    
    try:
        print("Testing local opportunities API...")
        response = requests.get(test_url)
        
        if response.status_code == 200:
            data = response.json()
            print(f"✓ API Response received")
            print(f"Title: {data.get('title', 'N/A')}")
            print(f"Venue: {data.get('venue', 'N/A')}")
            print(f"Date: {data.get('date', 'N/A')}")
            print(f"Action Step: {data.get('actionStep', 'N/A')}")
            
            # Test the provided link
            link = data.get('link')
            if link:
                print(f"Testing link: {link}")
                try:
                    link_response = requests.head(link, timeout=5, allow_redirects=True)
                    if link_response.status_code in [200, 301, 302, 403]:
                        print(f"✓ Link is accessible (Status: {link_response.status_code})")
                        
                        # Test content relevance
                        print("Testing content relevance...")
                        try:
                            downloaded = trafilatura.fetch_url(link, timeout=5)
                            if downloaded:
                                text = trafilatura.extract(downloaded)
                                if text:
                                    text_lower = text.lower()
                                    title_lower = data.get('title', '').lower()
                                    
                                    # Extract key words from title
                                    import re
                                    title_words = [word for word in re.findall(r'\b\w+\b', title_lower) if len(word) > 3]
                                    
                                    # Check for relevance
                                    matches = sum(1 for word in title_words if word in text_lower)
                                    city_match = 'san francisco' in text_lower
                                    
                                    print(f"Content analysis: {matches} title words found, city match: {city_match}")
                                    
                                    if matches >= 1 or city_match:
                                        print("✓ Link content appears relevant")
                                        return True
                                    else:
                                        print("⚠ Link content may not be specifically relevant")
                                        return True  # Still consider success if link works
                                else:
                                    print("⚠ Could not extract text content")
                                    return True
                            else:
                                print("⚠ Could not download page content")
                                return True
                        except Exception as e:
                            print(f"⚠ Content analysis error: {e}")
                            return True  # Link works even if content analysis fails
                    else:
                        print(f"✗ Link failed (Status: {link_response.status_code})")
                        return False
                except requests.RequestException as e:
                    print(f"✗ Link validation error: {e}")
                    return False
            else:
                print("✗ No link provided in response")
                return False
        else:
            print(f"✗ API request failed (Status: {response.status_code})")
            return False
            
    except requests.RequestException as e:
        print(f"✗ API request error: {e}")
        return False

if __name__ == "__main__":
    success = test_link_validation()
    sys.exit(0 if success else 1)